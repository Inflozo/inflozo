import { NextResponse, type NextRequest } from 'next/server'
import { readEntitlement } from '@/lib/plan'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { addAsset, assetBucket, replaceAsset } from '@/server/asset-io'
import { answerAsset, AssetCall } from '@/server/asset-upload'
import { strictPlan } from '@/server/retention'

/**
 * STORY 8.1 — AN UPLOAD'S ONE DOOR, in two intents: `sign` (an id, and a signed link for each object) and `done` (Storage's own
 * listing, then the row). STORY 8.5 — a replace is the same two, naming the image it `replaces`: 404 is that image no row of the caller's. What each decides is `server/asset-upload.ts`'s: 413 is the plan's image space (Story 8.3). A signed-out call is a 401 and never a redirect: the
 * page says so on the file's line and stays where it is.
 */

export const dynamic = 'force-dynamic'

const no = (status: number, body: string) => new NextResponse(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request: NextRequest) {
  const user = await currentUser()
  if (!user) return no(401, 'Not signed in')
  const call = AssetCall.safeParse(await request.json().catch(() => null))
  if (!call.success) return no(400, 'Not an upload')
  const db = await supabaseServer()
  const world = { db, userId: user.id, plan: () => strictPlan((log) => readEntitlement(db, user.id, log)), bucket: assetBucket(), add: addAsset, replace: replaceAsset }
  const { status, body } = await answerAsset(world, call.data)
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}
