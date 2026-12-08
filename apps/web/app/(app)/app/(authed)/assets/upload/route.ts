import { NextResponse, type NextRequest } from 'next/server'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { insertAsset } from '@/server/asset-io'
import { answerAsset, AssetCall } from '@/server/asset-upload'

/**
 * STORY 8.1 — AN UPLOAD'S ONE DOOR, in two intents: `sign` (an id, and a signed link for each object) and `done` (Storage's own
 * listing, then the row). What each decides is `server/asset-upload.ts`'s. A signed-out call is a 401 and never a redirect: the
 * page says so on the file's line and stays where it is.
 */

export const dynamic = 'force-dynamic'

const no = (status: number, body: string) => new NextResponse(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request: NextRequest) {
  const user = await currentUser()
  if (!user) return no(401, 'Not signed in')
  const call = AssetCall.safeParse(await request.json().catch(() => null))
  if (!call.success) return no(400, 'Not an upload')
  const { status, body } = await answerAsset({ db: await supabaseServer(), userId: user.id, insert: insertAsset }, call.data)
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}
