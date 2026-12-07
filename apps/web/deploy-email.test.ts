// Story 7.31 — what is said about a deploy that ended (`lib/deploy-email.ts`): FR-P1's fifth email and AD-25's `deploy` notification,
// and the two sends themselves (`server/deploy/tell-io.ts`) over a fake client and a fake Resend. Who is told and when is
// `deploy-run.test.ts`' (the 7.31 tests); the real send is walk step 132's (production, on the owner's go).
import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Finding } from '@inflozo/theme-compiler/gate'
import { HEALTH } from './lib/connect-rule.ts'
import { deployError, DEPLOY_WORDS, GHOST_PLANS_HELP, SNAPSHOT_CODES, type DeployCode, type DeployError } from './lib/deploy.ts'
import { DEPLOY_MAIL, deployFailedEmail, deployNotice, deployOutcomeData, outcomeOf, type EndedDeploy } from './lib/deploy-email.ts'
import { tellIo } from './server/deploy/tell-io.ts'

const P = '00000000-0000-4000-8000-0000000000aa'
const S = '00000000-0000-4000-8000-0000000000bb'
const U = '00000000-0000-4000-8000-0000000000cc'
const D = '00000000-0000-4000-8000-0000000000dd'
const HOST = 'ghost6.inflozo.com'
const finding: Finding = { code: 'markup_invalid', message: 'Home has a broken tag.', level: 'error', fatal: false, refs: ['home.hbs'] }
const mailOf = (error: DeployError | Finding) => deployFailedEmail({ host: HOST, error, projectId: P })
const ended = (over: Partial<EndedDeploy['deploy']> = {}, error: EndedDeploy['job']['error'] = null, stage_timings: EndedDeploy['job']['stage_timings'] = {}): EndedDeploy => ({
  job: { user_id: U, project_id: P, site_id: S, error, stage_timings },
  deploy: { id: D, version: '4.0.0', status: 'failed', gscan: null, quality: null, ...over },
  host: HOST,
})

test('the email, a refused key: the subject and heading name the site, the body is the window\'s own message and fix, one button to the site\'s keys, and the promise that nothing else follows', () => {
  const { subject, html, text } = mailOf(deployError('ghost_key_refused', { host: HOST, siteId: S }))
  assert.equal(subject, 'Deploy failed on ghost6.inflozo.com')
  assert.equal(text, [
    subject, '',
    DEPLOY_WORDS.keyRefused, '',
    DEPLOY_WORDS.keyRefusedBody, '',
    "Your live site hasn't changed.", '',
    `Reconnect site: https://app.inflozo.com/sites/keys?site=${S}`, '',
    HEALTH.emailOnly,
    'Inflozo · inflozo.com',
  ].join('\n'))
  // the sign-in email's card (R-74): the shell's own markup, the one ink button
  assert.ok(html.includes(`<title>${subject}</title>`) && html.includes('mark-light@2x.png'))
  assert.equal(html.split('border-radius:12px;">Reconnect site</a>').length, 2, 'one button')
  assert.equal(html.split(`href="https://app.inflozo.com/sites/keys?site=${S}"`).length, 3, 'the button and its pasteable link')
  assert.match(html, /This is the only email we'll send about this\./)
  assert.ok(html.includes("<div style=\"font-size:14px;line-height:1.55;color:#6E6A64;padding-top:10px;\">Your live site hasn't changed.</div>"), 'our own copy is not entity-escaped')
})

test('the button: the failure\'s own action, an in-app link made absolute and an outside one kept; with no link — or no action — "Open your project"', () => {
  assert.ok(mailOf(deployError('ghost_plan_refused', { host: HOST })).text.includes(`${DEPLOY_WORDS.plans}: ${GHOST_PLANS_HELP}`))
  assert.ok(mailOf(deployError('ghost_redirected', { host: HOST })).text.includes('Sites: https://app.inflozo.com/sites'))
  const open = `Open your project: https://app.inflozo.com/projects/${P}`
  for (const error of [deployError('library_update', { host: '' }), deployError('ghost_key_refused', { host: HOST }), { code: 'x', message: 'm', href: '/sites' }, finding]) assert.ok(mailOf(error).text.includes(open), error.code)
})

test('the detail is S8d′\'s: Ghost\'s own words beside the message, never a `compile_failed`\'s (ours, kept for us) — and a Finding is its message alone', () => {
  const refused = mailOf(deployError('ghost_theme_refused', { host: HOST, detail: 'Theme is not compatible' }))
  assert.ok(refused.text.includes(`${DEPLOY_WORDS.ghostRefused}\n\nTheme is not compatible\n`))
  const ours = mailOf({ code: 'compile_failed', message: DEPLOY_WORDS.ourFault, detail: 'partials/x.hbs: a library defect' })
  for (const body of [ours.html, ours.text]) assert.ok(!body.includes('library defect'))
  const found = mailOf(finding)
  for (const body of [found.html, found.text]) assert.ok(body.includes('Home has a broken tag.') && !body.includes('home.hbs'))
})

test('"Your live site hasn\'t changed." over EVERY code a deploy stores: said wherever Inflozo knows it, and left out for the four it does not', () => {
  const source = readFileSync('lib/deploy.ts', 'utf8')
  const from = source.indexOf('export type DeployCode =')
  const named = [...source.slice(from, source.indexOf('\n\n', from)).replace(/\/\/[^\n]*/g, '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1]!)
  const codes = [...named, ...SNAPSHOT_CODES] as DeployCode[]
  assert.ok(codes.includes('deploy_lost') && codes.includes('ghost_key_refused'), 'the control: the type was read')
  const silent = codes.filter((code) => {
    const { html, text } = mailOf(deployError(code, { host: HOST }))
    const said = [html, text].map((body) => body.includes(DEPLOY_MAIL.unchanged))
    assert.equal(said[0], said[1], `${code}: both parts agree`)
    return !said[0]
  })
  assert.deepEqual(silent.sort(), ['deploy_lost', 'deploy_running', 'ghost_unavailable', 'ghost_unreachable'])
  assert.ok(mailOf(finding).text.includes(DEPLOY_MAIL.unchanged), 'a blocked re-make sent nothing')
})

test('hostile text — a layer\'s name, Ghost\'s own words, a host — is text in the HTML and as it is in the plain part', () => {
  const nasty = `<b>"Hero"</b> & 'co' <img src=x onerror=alert(1)>`
  for (const { html, text } of [
    mailOf({ ...finding, message: nasty }),
    mailOf({ code: 'ghost_theme_refused', message: 'm', detail: nasty }),
    mailOf({ code: 'x', message: 'm', action: nasty, href: `/sites?x="><script>` }),
    deployFailedEmail({ host: nasty, error: finding, projectId: P }),
  ]) {
    assert.ok(!/<b>|<img src=x|<script/.test(html), html)
    assert.ok(html.includes('&lt;b&gt;&quot;Hero&quot;&lt;/b&gt; &amp;'))
    assert.ok(text.includes(nasty))
  }
})

test('the notification by the deploy\'s status: live with its warnings (both checkers\'), uploaded with the refusal\'s sentence or "not live", anything else failed — the link the failure\'s in-app fix, else the project', () => {
  const warns = (n: number) => ({ warnings: Array.from({ length: n }, () => finding) })
  const said = (e: EndedDeploy) => {
    const { title, body, link, data } = deployNotice(e)
    return { title, body, link, outcome: data.outcome }
  }
  const project = `/projects/${P}`
  assert.deepEqual(said(ended({ status: 'live', gscan: warns(0), quality: warns(0) })), { title: `${HOST} is live`, body: 'Deploy v4 finished clean — 0 errors, 0 warnings.', link: project, outcome: 'live' })
  assert.equal(said(ended({ status: 'live' })).body, 'Deploy v4 finished clean — 0 errors, 0 warnings.', 'no verdict stored')
  assert.equal(said(ended({ status: 'live', gscan: warns(1) })).body, 'Deploy v4 finished — 0 errors, 1 warning.')
  assert.equal(said(ended({ status: 'live', gscan: warns(1), quality: warns(1) })).body, 'Deploy v4 finished — 0 errors, 2 warnings.')
  assert.deepEqual(said(ended({ status: 'uploaded', version: '5.0.0' })), { title: `v5 is on ${HOST} but isn't live yet`, body: DEPLOY_WORDS.notLiveTitle, link: project, outcome: 'uploaded' })
  const key = deployError('ghost_key_refused', { host: HOST, siteId: S })
  assert.deepEqual(said(ended({ status: 'uploaded' }, key)), { title: `v4 is on ${HOST} but isn't live yet`, body: DEPLOY_WORDS.keyRefused, link: `/sites/keys?site=${S}`, outcome: 'uploaded' })
  for (const status of ['failed', 'checking', 'compiling'] as const) {
    assert.equal(outcomeOf(status), 'failed', status)
    assert.deepEqual(said(ended({ status }, key)), { title: `Deploy failed on ${HOST}`, body: DEPLOY_WORDS.keyRefused, link: `/sites/keys?site=${S}`, outcome: 'failed' })
  }
  // an outside link (Ghost's plans) is the email's button, never the feed's: the row opens the project
  assert.equal(said(ended({}, deployError('ghost_plan_refused', { host: HOST }))).link, project)
  assert.equal(said(ended({}, finding)).body, finding.message)
})

test('7.32 (DW-425, R-320) the notification where Ghost may have switched — the switch\'s answer lost, or the deploy lost once the switch began: "may already be live", over the window\'s heading or R-316\'s sentence. The controls: a switch Ghost refused, a deploy lost before any switch, a refused key, and a deploy Ghost does not hold or made live', () => {
  const maybe = `v5 is on ${HOST} and may already be live`
  const notYet = `v5 is on ${HOST} but isn't live yet`
  const said = (status: 'uploaded' | 'live' | 'failed', error: EndedDeploy['job']['error'], timings: EndedDeploy['job']['stage_timings']) => {
    const { title, body, data } = deployNotice(ended({ status, version: '5.0.0' }, error, timings))
    return [title, body, data.outcome]
  }
  const lost = deployError('deploy_lost', { host: HOST })
  const at = { at: '2026-12-07T10:00:00Z' }
  assert.deepEqual(said('uploaded', null, { activating: { ...at, lost: true } }), [maybe, 'Your theme is on your site and may already be live.', 'uploaded'])
  assert.deepEqual(said('uploaded', lost, { uploading: at, activating: at }), [maybe, DEPLOY_WORDS.lost(HOST), 'uploaded'])
  assert.deepEqual(said('uploaded', null, { activating: at }), [notYet, DEPLOY_WORDS.notLiveTitle, 'uploaded'])
  assert.deepEqual(said('uploaded', lost, { uploading: at }), [notYet, DEPLOY_WORDS.lost(HOST), 'uploaded'])
  // an earlier switch, refused and closed: losing track before another was sent is no "maybe"
  assert.deepEqual(said('uploaded', lost, { uploading: at, activating: { ...at, ms: 900 } }), [notYet, DEPLOY_WORDS.lost(HOST), 'uploaded'])
  assert.deepEqual(said('uploaded', deployError('ghost_key_refused', { host: HOST, siteId: S }), { activating: at }), [notYet, DEPLOY_WORDS.keyRefused, 'uploaded'])
  assert.deepEqual(said('failed', lost, { uploading: at, activating: at })[0], `Deploy failed on ${HOST}`)
  assert.deepEqual(said('live', null, { activating: { ...at, lost: true } })[0], `${HOST} is live`)
})

test('the payload (AD-25): ids and codes only, parsed on write — a row whose id is not one is refused', () => {
  const row = deployNotice(ended({}, deployError('deploy_lost', { host: HOST })))
  assert.equal(row.kind, 'deploy')
  assert.equal(row.user_id, U)
  assert.deepEqual(deployOutcomeData.parse(JSON.parse(JSON.stringify(row.data))), { event: 'deploy_outcome', outcome: 'failed', deploy_id: D, site_id: S, project_id: P, code: 'deploy_lost' })
  assert.ok(!('code' in deployNotice(ended({ status: 'live' })).data))
  assert.throws(() => deployNotice(ended({ id: 'not-an-id' })))
})

// ── the two sends (`tell-io.ts`) ─────────────────────────────────────────────────────────────────────────────────────

const row = deployNotice(ended({}, finding))
const email = mailOf(finding)
const TO = 'maya@orbitweekly.com'
type Client = { insert?: { error: { code: string } | null } | Error; user?: { data: { user: { email?: string } | null }; error: { code: string } | null } | Error }
/** A fake service role and Resend; the keys are fixtures, put back after the test */
function senders(t: TestContext, over: Client & { resend?: number | Error } = {}) {
  const inserted: unknown[] = []
  const posted: { to: string[]; subject: string }[] = []
  const logs: string[] = []
  const answer = <T>(a: T | Error): T => {
    if (a instanceof Error) throw a
    return a
  }
  for (const level of ['log', 'error'] as const) t.mock.method(console, level, (...a: unknown[]) => void logs.push(JSON.stringify(a)))
  t.mock.method(globalThis, 'fetch', async (_url: string, init: { body: string }) => {
    const status = answer(over.resend ?? 200)
    posted.push(JSON.parse(init.body))
    return new Response(JSON.stringify(status === 200 ? { id: 'sent-1' } : { name: 'x' }), { status })
  })
  const env = { key: process.env.RESEND_API_KEY, from: process.env.RESEND_FROM }
  process.env.RESEND_API_KEY = 'fixture'
  process.env.RESEND_FROM = 'Inflozo <x@example.com>'
  t.after(() => {
    for (const [name, was] of [['RESEND_API_KEY', env.key], ['RESEND_FROM', env.from]] as const) {
      if (was === undefined) delete process.env[name]
      else process.env[name] = was
    }
  })
  const client = {
    from: (table: string) => ({
      insert: async (r: unknown) => {
        const a = answer(over.insert ?? { error: null })
        if (!a.error) inserted.push([table, r])
        return a
      },
    }),
    auth: { admin: { getUserById: async () => answer(over.user ?? { data: { user: { email: TO } }, error: null }) } },
  } as unknown as SupabaseClient
  return { io: tellIo(() => client), inserted, posted, logs }
}

test('tell-io: the row goes to `notifications` as built, and the email to the user\'s own address — no address, host or title in a log line', async (t) => {
  const s = senders(t)
  await s.io.notify(row)
  await s.io.mail(U, email)
  assert.deepEqual(s.inserted, [['notifications', row]])
  assert.deepEqual(s.posted.map((p) => [p.to, p.subject]), [[[TO], email.subject]])
  assert.ok(!s.logs.some((l) => l.includes(TO) || l.includes(HOST) || l.includes('fixture')), s.logs.join('\n'))
  assert.ok(s.logs.some((l) => l.includes('email sent') && l.includes('sent-1')))
})

test('tell-io: everything is logged and swallowed — Resend down or refusing, no address, the user unreadable, the insert refused or thrown, the service role missing', async (t) => {
  const cases: [string, Parameters<typeof senders>[1], string][] = [
    ['Resend down', { resend: new Error('ETIMEDOUT') }, '"status":0'],
    ['Resend refusing', { resend: 422 }, '"status":422'],
    ['no address', { user: { data: { user: { } }, error: null } }, 'no_address'],
    ['the user unreadable', { user: { data: { user: null }, error: { code: 'user_not_found' } } }, 'user_not_found'],
    ['the user\'s read thrown', { user: Object.assign(new Error('x'), { code: 'ECONNRESET' }) }, 'ECONNRESET'],
    ['the insert refused', { insert: { error: { code: '23503' } } }, '23503'],
    ['the insert thrown', { insert: Object.assign(new Error('x'), { code: 'ECONNRESET' }) }, 'ECONNRESET'],
  ]
  for (const [name, over, said] of cases) await t.test(name, async (t) => {
    const s = senders(t, over)
    await s.io.notify(row)
    await s.io.mail(U, email)
    assert.ok(s.logs.some((l) => l.includes(said)), `${name}: ${s.logs.join('\n')}`)
    // one failing never stops the other
    assert.equal(s.inserted.length, 'insert' in over! ? 0 : 1, name)
    assert.equal(s.posted.length, 'insert' in over! || over!.resend === 422 ? 1 : 0, name)
  })
  await t.test('no service role', async (t) => {
    senders(t)
    const io = tellIo(() => {
      throw new Error('SUPABASE_SECRET_KEY is not set')
    })
    await io.notify(row)
    await io.mail(U, email)
  })
})
