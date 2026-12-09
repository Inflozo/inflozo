import { NextResponse, type NextRequest } from 'next/server'
import { inFolder, SHARE_LINK_DAYS } from '@/lib/assets'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { z } from '@/lib/zod'
import { signFile } from '@/server/asset-io'

/**
 * STORY 8.5 — S10d'S COPY URL (R-329): a link anyone can open for `SHARE_LINK_DAYS`, signed for the image's stored original — the one
 * signed URL that is not short-lived (AD-32's note). It names that exact file, so a delete stops it within a minute (Storage's CDN keeps its
 * copy a few seconds, executed at 8.5's Review) and a replace within a day (the nightly pass takes
 * the old file). The row is read on the caller's own session: another account's id is no row, a 404. Signed out a 401, never a redirect:
 * the window says so where it stands.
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
  const { data: row, error } = await (await supabaseServer()).from('assets').select('renditions').eq('id', call.data.id).maybeSingle<{ renditions: Record<string, unknown> | null }>()
  if (error) {
    console.error('assets: an image could not be read for its link', { code: error.code })
    return no(502, 'The image could not be read')
  }
  const original = row?.renditions?.original
  if (row === null || !inFolder(user.id, original)) return no(404, 'No such image')
  const signed = await signFile(original, SHARE_LINK_DAYS * 24 * 60 * 60)
  if ('url' in signed) return NextResponse.json({ url: signed.url }, { headers })
  return signed.missing ? no(404, 'No such image') : no(502, 'The link could not be made')
}
