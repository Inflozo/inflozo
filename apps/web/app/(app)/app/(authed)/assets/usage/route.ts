import { NextResponse, type NextRequest } from 'next/server'
import { IDS_AT_ONCE, isImageId } from '@/lib/assets'
import { isUuid } from '@/lib/editor'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { answerUsage } from '@/server/asset-usage'

/**
 * STORY 8.4 — WHERE ONE OF THE CALLER'S IMAGES IS USED, for S10c's window: the index's projects, and `also`, the projects this browser's
 * own copy names it in (at most `IDS_AT_ONCE`), each with the sections that place it (`server/asset-usage.ts`). `owner` is whose library
 * the page was drawn for, as `assets/list` reads it: another tab may have signed in to somebody else's since, and that is signed out.
 * Never a redirect: the window says so where it stands.
 */

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }
const no = (status: number, body: string) => new NextResponse(body, { status, headers })

export async function GET(request: NextRequest) {
  const user = await currentUser()
  const asked = request.nextUrl.searchParams
  if (!user || (asked.get('owner') ?? user.id) !== user.id) return no(401, 'Not signed in')
  const id = asked.get('id') ?? ''
  const also = asked.get('also')?.split(',') ?? []
  if (!isImageId(id) || also.length > IDS_AT_ONCE || !also.every(isUuid)) return no(400, 'Not an image')
  const { status, body } = await answerUsage(await supabaseServer(), id, also)
  return status === 200 ? NextResponse.json(body, { headers }) : no(502, 'Where it is used could not be read')
}
