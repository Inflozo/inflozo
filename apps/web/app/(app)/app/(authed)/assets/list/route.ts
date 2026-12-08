import { NextResponse, type NextRequest } from 'next/server'
import { isUuid } from '@/lib/editor'
import { IDS_AT_ONCE } from '@/lib/assets'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { readImages } from '@/server/asset-list'

/**
 * STORY 8.2 — THE CALLER'S OWN IMAGES, for the editor's Image Picker: all of them, or the ones `ids` names (an image a doc names and
 * the editor does not know). `owner` is whose library the page was drawn for: another tab may have signed in to somebody else's
 * since, and that is signed out. Never a redirect: the picker says so where it stands.
 */

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }
const no = (status: number, body: string) => new NextResponse(body, { status, headers })

export async function GET(request: NextRequest) {
  const user = await currentUser()
  const asked = request.nextUrl.searchParams
  if (!user || (asked.get('owner') ?? user.id) !== user.id) return no(401, 'Not signed in')
  const ids = asked.get('ids')?.split(',')
  if (ids !== undefined && (ids.length > IDS_AT_ONCE || !ids.every(isUuid))) return no(400, 'Not images')
  const images = await readImages(await supabaseServer(), ids)
  return images === null ? no(502, 'The library could not be read') : NextResponse.json({ images }, { headers })
}
