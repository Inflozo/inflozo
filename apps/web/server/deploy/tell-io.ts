import type { SupabaseClient } from '@supabase/supabase-js'
import type { DeployNotice } from '../../lib/deploy-email.ts'
import { sendEmail } from '../../lib/email.ts'

/**
 * STORY 7.31 — HOW AN ENDED DEPLOY IS TOLD (`run.ts`' `tell` decides who and when; `lib/deploy-email.ts` says it): one `notifications`
 * row (server-written, AD-25) and FR-P1's fifth email. BOTH LOG AND SWALLOW: the deploy has already ended, so a row that would not
 * land or a send that failed is a line in the log and changes nothing.
 *
 * THE SERVICE ROLE IS HANDED IN (7.24's `heldNamesIn`), as a function because `DEPLOY_IO` is built at module load, where its key may be
 * unset (`next build`). So this file is on no list, and `node --test` reaches it.
 *
 * NEVER AN ADDRESS, A HOST, A TITLE OR A KEY IN A LOG LINE: ids, codes and the send's status.
 */
export type TellIo = {
  notify: (row: DeployNotice) => Promise<void>
  mail: (userId: string, email: { subject: string; html: string; text: string }) => Promise<void>
}

const codeOf = (e: unknown): string | undefined => {
  const code = (e as { code?: unknown } | null)?.code
  return typeof code === 'string' ? code : undefined
}

export const tellIo = (client: () => SupabaseClient): TellIo => ({
  async notify(row) {
    try {
      const { error } = await client().from('notifications').insert(row)
      if (error) console.error('deploy-tell: the notification was not written', { deploy: row.data.deploy_id, code: error.code })
    } catch (e) {
      console.error('deploy-tell: the notification was not written', { deploy: row.data.deploy_id, code: codeOf(e) })
    }
  },
  // the address from GoTrue's admin API, as `site-health.ts` reads it: the night's pass acts for nobody, so there is no session to ask
  async mail(userId, email) {
    try {
      const { data, error } = await client().auth.admin.getUserById(userId)
      const to = data?.user?.email
      if (error || !to) return console.error('deploy-tell: no address', { user: userId, code: error?.code ?? 'no_address' })
      const sent = await sendEmail({ to, ...email })
      if (sent.ok) console.log('deploy-tell: email sent', { user: userId, id: sent.id })
      else console.error('deploy-tell: email failed', { user: userId, status: sent.status })
    } catch (e) {
      console.error('deploy-tell: email failed', { user: userId, code: codeOf(e) })
    }
  },
})
