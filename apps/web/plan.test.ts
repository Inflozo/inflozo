import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import {
  atCap,
  atSiteCap,
  capSentence,
  creditShown,
  goProLabel,
  includesProjects,
  includesSites,
  isFull,
  PLANS,
  PRICE,
  planFor,
  planName,
  readEntitlement,
  roomLeft,
  siteCapSentence,
  storageBytes,
  storageLabel,
  storageSentence,
} from './lib/plan.ts'

// Appendix F.1 is the sole definition of Free/Pro gating, and the resolver's third column —
// `pro_past_due` — is the row AD-28 exists to keep from diverging. Both are asserted here.

test('planFor: free, absent and unknown resolve to Free; both Pro states to Pro', () => {
  assert.equal(planFor('free'), 'free')
  assert.equal(planFor(undefined), 'free')
  assert.equal(planFor(null), 'free')
  assert.equal(planFor('pro_active'), 'pro')
  // The grace window keeps EVERY Pro capability (F.1's third column) — the one row that has
  // gone wrong in this project before.
  assert.equal(planFor('pro_past_due'), 'pro')
})

test('Story 7.28 — creditShown: Free always carries the credit, whatever is stored; Pro carries it exactly while its switch is on', () => {
  assert.equal(creditShown('free', true), true)
  // a stored false on Free (switched off while Pro, or posted by hand) never removes it — FR-J15
  assert.equal(creditShown('free', false), true)
  assert.equal(creditShown('pro', true), true)
  assert.equal(creditShown('pro', false), false, 'the control: the one way to no credit')
  // past due is Pro (F.1's third column), so its switch is honoured
  assert.equal(creditShown(planFor('pro_past_due'), false), false)
})

/**
 * AD-28's DEGRADATION, EXECUTED (DW-29, Story 5.24b): the read `resolveEntitlement` makes, through
 * a real `createClient` (`@supabase/supabase-js` 2.115.0) against a local PostgREST stand-in. Not a
 * fake client: the query is built, sent and parsed by the library the app ships. Each answer is
 * checked to have reached the server, so a Free that came from a refused connection instead of the
 * 500 cannot pass for the rule.
 */
test('readEntitlement: a 500 is Free and one log line, a pro_active row is Pro', async (t) => {
  const USER = '11111111-1111-1111-1111-111111111111'
  let answer: { status: number; body: unknown } = { status: 200, body: [] }
  const seen: string[] = []
  const server = createServer((request, response) => {
    seen.push(request.url ?? '')
    response.writeHead(answer.status, { 'content-type': 'application/json' })
    response.end(JSON.stringify(answer.body))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const client = createClient(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, 'publishable', {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const errors: unknown[][] = []
  const log = { error: (...line: unknown[]) => errors.push(line) }

  answer = { status: 500, body: { code: 'XX000', details: null, hint: null, message: 'down' } }
  assert.equal(await readEntitlement(client, USER, log), 'free', 'a failed read is Free, never a throw')
  assert.deepEqual(errors, [['entitlement: read failed', { code: 'XX000' }]], 'one line, and no user id in it')
  assert.deepEqual(seen, [`/rest/v1/entitlements?select=state&user_id=eq.${USER}`], 'the 500 is what was answered')

  answer = { status: 200, body: [{ state: 'pro_active' }] }
  assert.equal(await readEntitlement(client, USER, log), 'pro', 'the control: the same read of a Pro row is Pro')
  assert.equal(errors.length, 1, 'a read that worked logs nothing')
})

test('planName is the badge’s word', () => {
  assert.equal(planName('free'), 'Free')
  assert.equal(planName('pro'), 'Pro')
})

test('the sentences pluralise from the number, never from a typed string', () => {
  assert.equal(includesProjects('free'), 'Free includes 1 project')
  assert.equal(includesProjects('pro'), `Pro includes ${PLANS.pro.projects} projects`)
  assert.equal(capSentence('free'), `Free includes 1 project. Pro gives you ${PLANS.pro.projects}.`)
  // On Pro there is no way out to name, so the sentence is the pill's and nothing more.
  assert.equal(capSentence('pro'), `Pro includes ${PLANS.pro.projects} projects.`)
  assert.equal(goProLabel(), `Go Pro — $${PRICE.monthly}/mo`)
})

test('a one-project plan would still read “1 project”, and a 25-project plan “25 projects”', () => {
  // The pluralisation is the branch; proving it on the shipped numbers alone would pass with
  // the branch deleted only if both plans happened to agree, which they do not.
  assert.match(includesProjects('free'), / 1 project$/)
  assert.match(includesProjects('pro'), /s$/)
})

/**
 * The rows are a TRANSCRIPTION of Appendix F.1, so they are checked against it rather than
 * trusted — the same argument `tokens.test.ts` makes about the export.
 */
test('every number in PLANS occurs in Appendix F.1’s own table', () => {
  const prd = readFileSync(
    join(process.cwd(), '..', '..', '_bmad-output', 'planning-artifacts', 'prds',
      'prd-Inflozo-2026-08-17', 'prd.md'),
    'utf8',
  )
  const matrix = /### F\.1 Plan matrix([\s\S]*?)\n### F\.2/.exec(prd)
  assert.ok(matrix, 'Appendix F.1 was not found in the PRD — this test reads the table, not a copy of it')

  const rows = matrix[1]
  assert.match(rows, new RegExp(`\\|\\s*Projects\\s*\\|\\s*${PLANS.free.projects}\\s*\\|\\s*${PLANS.pro.projects}\\s`))
  assert.match(rows, new RegExp(`\\|\\s*Site connections\\s*\\|\\s*${PLANS.free.sites}\\s*\\|\\s*${PLANS.pro.sites}\\s`))
  assert.match(rows, new RegExp(`\\|\\s*Asset storage\\s*\\|\\s*${PLANS.free.storageMb} MB\\s*\\|\\s*${PLANS.pro.storageMb / 1024} GB\\s`))
  assert.match(rows, new RegExp(`\\|\\s*Per-upload cap\\s*\\|\\s*${PLANS.free.uploadMb} MB`))
  assert.match(rows, new RegExp(`\\|\\s*Deploy history / rollback\\s*\\|\\s*last ${PLANS.free.history}\\s*\\|\\s*last ${PLANS.pro.history} `))
  assert.ok(rows.includes(`$${PRICE.monthly}/mo · $${PRICE.yearly}/yr`), 'the price is not F.1’s price')
})

// FR-B4's comparison itself, which nothing executed while it was written out at three call
// sites: `pnpm check`, `pnpm build` and the RLS gate were all green with the paywall inverted,
// and only a hand-driven fixture pass would have caught it (review, 2026-09-05).
test('atCap: refuses AT the cap and not below it, on both plans', () => {
  for (const plan of ['free', 'pro'] as const) {
    const cap = PLANS[plan].projects
    assert.equal(atCap(plan, 0), false, `${plan}: an empty account is never at the cap`)
    assert.equal(atCap(plan, cap - 1), false, `${plan}: one below the cap still creates`)
    assert.equal(atCap(plan, cap), true, `${plan}: the cap itself refuses`)
    assert.equal(atCap(plan, cap + 1), true, `${plan}: over the cap refuses`)
  }
  // And the two plans really do differ, so a single shared number could not satisfy both.
  assert.equal(atCap('free', 1), true)
  assert.equal(atCap('pro', 1), false)
})

// Story 3.2: the same two shapes one row down the plan table. Sites and projects are DIFFERENT
// numbers on the same plan, so a predicate that read the wrong column would let a Free account
// connect as many sites as it may make projects — and on Free those numbers happen to agree,
// which is exactly how such a bug survives a test that only tries Free.
test('atSiteCap: refuses AT the site cap and not below it, on both plans', () => {
  for (const plan of ['free', 'pro'] as const) {
    const cap = PLANS[plan].sites
    assert.equal(atSiteCap(plan, 0), false, `${plan}: an account with no site is never at the cap`)
    assert.equal(atSiteCap(plan, cap - 1), false, `${plan}: one below the cap still connects`)
    assert.equal(atSiteCap(plan, cap), true, `${plan}: the cap itself refuses`)
  }
  // The two plans really differ, so one shared number could not satisfy both.
  assert.equal(atSiteCap('free', 1), true)
  assert.equal(atSiteCap('pro', 1), false)
  // And it is the SITES column, not the projects one — the two agree on Free and not on Pro.
  assert.notEqual(PLANS.pro.sites, PLANS.pro.projects)
  assert.equal(atSiteCap('pro', PLANS.pro.sites), true)
  assert.equal(atCap('pro', PLANS.pro.sites), false)
})

test('S11c’s sentence pluralises from the number, never from a typed string', () => {
  assert.equal(includesSites('free'), 'Free includes 1 site')
  assert.equal(includesSites('pro'), `Pro includes ${PLANS.pro.sites} sites`)
  assert.equal(siteCapSentence('free'), `Free includes 1 site. Pro connects up to ${PLANS.pro.sites}.`)
  // On Pro there is nothing further to sell, so it is the first clause and nothing more.
  assert.equal(siteCapSentence('pro'), `Pro includes ${PLANS.pro.sites} sites.`)
  assert.match(includesSites('free'), / 1 site$/)
  assert.match(includesSites('pro'), /s$/)
})

// Story 8.3 — FR-K3's image space, one row down again: the same shapes, and the storage column read, never typed.
test('the image space: exactly what is left fits, nothing is left at the limit or over it, and a space unread is never full', () => {
  for (const plan of ['free', 'pro'] as const) {
    const cap = storageBytes(plan)
    assert.equal(cap, PLANS[plan].storageMb * 1024 * 1024)
    assert.equal(roomLeft({ plan, used: 0 }), cap)
    assert.equal(roomLeft({ plan, used: cap - 1 }), 1)
    assert.equal(isFull({ plan, used: cap - 1 }), false, `${plan}: one byte left is room`)
    assert.equal(isFull({ plan, used: cap }), true, `${plan}: the limit itself is full`)
    assert.equal(roomLeft({ plan, used: cap + 5 }), 0, `${plan}: over is nothing left, never less`)
  }
  // the two plans differ, so a shared number could not pass both
  assert.equal(isFull({ plan: 'free', used: storageBytes('free') }), true)
  assert.equal(isFull({ plan: 'pro', used: storageBytes('free') }), false)
  assert.equal(isFull(null), false, 'a space unread is the server’s to decide')
})

test('the image space’s sentences, from the table', () => {
  assert.equal(storageLabel('free'), `${PLANS.free.storageMb} MB`)
  assert.equal(storageLabel('pro'), `${PLANS.pro.storageMb / 1024} GB`)
  // the spec's words, at F.1's numbers
  assert.equal(storageSentence('free'), 'Free includes 100 MB of images. Pro gives you 5 GB.')
  assert.equal(storageSentence('pro'), 'Pro includes 5 GB of images.')
})
