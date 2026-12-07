import { z } from './zod.ts'
import type { Finding } from '@inflozo/theme-compiler/gate'
import { APP } from '../routing.ts'
import { HEALTH } from './connect-rule.ts'
import { DEPLOY_WORDS, versionLabel, versionNumber, type DeployError, type DeployStatus, type Timings } from './deploy.ts'
import { emailShell, escape } from './email-shell.ts'

/**
 * STORY 7.31 — WHAT IS SAID ABOUT A DEPLOY THAT ENDED: FR-P1's FIFTH EMAIL (the deploy failure notice) and AD-25's `deploy`
 * notification, one home for both. `server/deploy/run.ts`' `tell` decides who is told and when; `tell-io.ts` writes and sends.
 *
 * NO SECOND WORDING OF ANY FAILURE (R-170). The email's body is the job's own stored envelope, as S8d′ shows it: its `message`, its
 * `detail` (never a `compile_failed`'s, which is the compile's words kept for us), its `action` and `href` as the one button. A gate's
 * `Finding` is its message alone.
 *
 * IT RIDES `lib/email-shell.ts`, whose header names this story: a transactional email is not a drawn surface, so its nearest drawn
 * thing is the sign-in email (R-74). One email per failed deploy and never a second (FR-P2), so it ends on `HEALTH.emailOnly`.
 *
 * PURE, and every string from the envelope or the site is escaped in the HTML: it can hold a layer's name the customer typed or Ghost's
 * own text. The plain `text` part carries it as it is.
 */

/** The one list of these words (R-170); each failure's own sentence is `DEPLOY_WORDS`', stored in the job's envelope */
export const DEPLOY_MAIL = {
  /** the subject, the heading and the notification's title (S3e's own line) */
  failed: (host: string) => `Deploy failed on ${host}`,
  unchanged: "Your live site hasn't changed.",
  open: 'Open your project',
  only: HEALTH.emailOnly,
  live: (host: string) => `${host} is live`,
  finished: (n: number, warnings: number) =>
    warnings === 0 ? `Deploy ${versionLabel(n)} finished clean — 0 errors, 0 warnings.` : `Deploy ${versionLabel(n)} finished — 0 errors, ${warnings} warning${warnings === 1 ? '' : 's'}.`,
  uploaded: (n: number, host: string) => `${versionLabel(n)} is on ${host} but isn't live yet`,
  /** STORY 7.32 (R-320) — the same, where Ghost may have made the switch */
  maybeLive: (n: number, host: string) => `${versionLabel(n)} is on ${host} and may already be live`,
} as const

/** Where Inflozo does not know whether the site changed, the email never says it has not */
const UNKNOWN: readonly string[] = ['deploy_lost', 'ghost_unavailable', 'ghost_unreachable', 'deploy_running']

export type Outcome = 'live' | 'uploaded' | 'failed'
/** A deploy's outcome by the status it ended at: Ghost holds the theme (`live`, `uploaded`), or it does not */
export const outcomeOf = (status: DeployStatus): Outcome => (status === 'live' || status === 'uploaded' ? status : 'failed')

/** AD-25: THE PAYLOAD, declared beside its words for E13's reader (Story 13.4) and parsed before the insert. Ids and codes only */
export const deployOutcomeData = z.object({
  event: z.literal('deploy_outcome'),
  outcome: z.enum(['live', 'uploaded', 'failed']),
  deploy_id: z.uuid(),
  site_id: z.uuid(),
  project_id: z.uuid(),
  code: z.string().optional(),
})

/** One `notifications` row about an ended deploy */
export type DeployNotice = { user_id: string; kind: 'deploy'; title: string; body: string | null; link: string; data: z.infer<typeof deployOutcomeData> }

/** A deploy as it ended: the job's row and its deploy's, and the site's host */
export type EndedDeploy = {
  job: { user_id: string; project_id: string; site_id: string; error: DeployError | Finding | null; stage_timings: Timings }
  deploy: { id: string; version: string; status: DeployStatus; gscan: { warnings: readonly unknown[] } | null; quality: { warnings: readonly unknown[] } | null }
  host: string
}

const isFinding = (e: DeployError | Finding): e is Finding => 'level' in e
const projectPath = (id: string) => `/projects/${id}`

/** STORY 7.32 (DW-425, R-320) — Ghost holds the theme, and may have switched to it: the switch's answer was lost, or we were killed
 *  inside it, so its stage never closed (no `ms`). An earlier switch Ghost refused has closed, and is no "maybe" (the Review) */
const maybeLive = ({ error, stage_timings: { activating } }: EndedDeploy['job']): boolean =>
  activating?.lost === true || (error?.code === 'deploy_lost' && activating !== undefined && activating.ms === undefined)

/** THE NOTIFICATION, by the deploy's status. `link` is the failure's in-app fix, else the project. Throws only where AD-25's payload
 *  does not parse */
export function deployNotice({ job, deploy, host }: EndedDeploy): DeployNotice {
  const outcome = outcomeOf(deploy.status)
  const { error } = job
  const n = versionNumber(deploy.version)
  const [onSite, onSiteBody] = maybeLive(job) ? [DEPLOY_MAIL.maybeLive, DEPLOY_WORDS.maybeLiveTitle] : [DEPLOY_MAIL.uploaded, DEPLOY_WORDS.notLiveTitle]
  const href = error !== null && !isFinding(error) && error.href?.startsWith('/') ? error.href : projectPath(job.project_id)
  return {
    user_id: job.user_id,
    kind: 'deploy',
    title: outcome === 'live' ? DEPLOY_MAIL.live(host) : outcome === 'uploaded' ? onSite(n, host) : DEPLOY_MAIL.failed(host),
    body: outcome === 'live'
      ? DEPLOY_MAIL.finished(n, (deploy.gscan?.warnings.length ?? 0) + (deploy.quality?.warnings.length ?? 0))
      : error?.message ?? (outcome === 'uploaded' ? onSiteBody : null),
    link: href,
    data: deployOutcomeData.parse({
      event: 'deploy_outcome', outcome, deploy_id: deploy.id, site_id: job.site_id, project_id: job.project_id,
      ...(error === null ? {} : { code: error.code }),
    }),
  }
}

/** THE EMAIL: which site, what went wrong in the window's own words, and one button to the fix. */
export function deployFailedEmail({ host, error, projectId }: { host: string; error: DeployError | Finding; projectId: string }): { subject: string; html: string; text: string } {
  const subject = DEPLOY_MAIL.failed(host)
  // S8d′'s own rule for what it shows beside the message
  const detail = isFinding(error) || error.code === 'compile_failed' ? undefined : error.detail
  const said = [error.message, ...(detail === undefined ? [] : [detail])]
  const unchanged = UNKNOWN.includes(error.code) ? [] : [DEPLOY_MAIL.unchanged]
  const fix = isFinding(error) || error.action === undefined || error.href === undefined ? { label: DEPLOY_MAIL.open as string, href: projectPath(projectId) } : { label: error.action, href: error.href }
  const url = fix.href.startsWith('/') ? `https://${APP}${fix.href}` : fix.href

  const html = emailShell({
    subject: escape(subject),
    preheader: escape(error.message),
    heading: escape(subject),
    paragraphs: [...said.map(escape), ...unchanged],
    button: { label: escape(fix.label), url },
    note: DEPLOY_MAIL.only,
  })

  const text = [
    subject,
    '',
    ...[...said, ...unchanged].flatMap((line) => [line, '']),
    `${fix.label}: ${url}`,
    '',
    DEPLOY_MAIL.only,
    'Inflozo · inflozo.com',
  ].join('\n')

  return { subject, html, text }
}
