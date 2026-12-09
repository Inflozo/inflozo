import { NextResponse, type NextRequest } from 'next/server'
import { z } from '@/lib/zod'
import { readEntitlement } from '@/lib/plan'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { removeFiles } from '@/server/asset-io'
import { answerDelete } from '@/server/asset-usage'
import { strictPlan } from '@/server/retention'

/**
 * STORY 8.4 — AN IMAGE'S DELETE: its files, then its row, then the space as it then stands (`server/asset-usage.ts`). `owner` is whose
 * library the page was drawn for, as the upload's calls name it. A signed-out call is a 401 and never a redirect: the window says so.
 */

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }
const no = (status: number, body: string) => new NextResponse(body, { status, headers })
const Call = z.object({ owner: z.uuid(), id: z.uuid() })

export async function POST(request: NextRequest) {
  const user = await currentUser()
  if (!user) return no(401, 'Not signed in')
  const call = Call.safeParse(await request.json().catch(() => null))
  if (!call.success) return no(400, 'Not an image')
  if (call.data.owner !== user.id) return no(401, 'Not signed in')
  const db = await supabaseServer()
  const { status, body } = await answerDelete({ db, userId: user.id, plan: () => strictPlan((log) => readEntitlement(db, user.id, log)), remove: removeFiles }, call.data.id)
  return status === 200 ? NextResponse.json(body, { headers }) : no(502, 'The image could not be deleted')
}
