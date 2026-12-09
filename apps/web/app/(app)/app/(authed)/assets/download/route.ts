import { NextResponse, type NextRequest } from 'next/server'
import { downloadName, inFolder, isImageId } from '@/lib/assets'
import { signedAnswer, signInAnswer } from '@/lib/signed-download'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { signFile } from '@/server/asset-io'

/**
 * STORY 8.5 — S10d'S DOWNLOAD: one of the caller's own images, as the file it is stored as (`harbour.jpg` as a WebP comes down as
 * `harbour.webp`). The row is read on the caller's own session, so another account's id is no row and a 404; its original is held to the
 * caller's own folder (`inFolder`) and signed for 60 seconds, named as an attachment (AD-13: no bytes through this function). Answered as
 * 7.23b's four Downloads are (`lib/signed-download.ts`): `{ url }` to the follower, a 303 to a link, and signed out a 401 or the sign-in.
 * A row or a file that is gone is a 404, never a 502.
 */

export const dynamic = 'force-dynamic'

const DOWNLOAD_S = 60
const headers = { 'Cache-Control': 'no-store' }
const no = (status: number, body: string) => new NextResponse(body, { status, headers })

export async function GET(request: NextRequest) {
  const user = await currentUser()
  const asked = request.nextUrl.searchParams
  // `owner` is whose library the page was drawn for: another tab may have signed in to somebody else's since, and that is signed out
  if (!user || (asked.get('owner') ?? user.id) !== user.id) return signInAnswer(request)
  const id = asked.get('id') ?? ''
  if (!isImageId(id)) return no(404, 'Not an image')
  const { data: row, error } = await (await supabaseServer()).from('assets').select('display_name, mime, renditions').eq('id', id).maybeSingle<{ display_name: string; mime: string; renditions: Record<string, unknown> | null }>()
  if (error) {
    console.error('assets: an image could not be read for its download', { code: error.code })
    return no(502, 'The image could not be read')
  }
  const original = row?.renditions?.original
  if (row === null || !inFolder(user.id, original)) return no(404, 'No such image')
  const signed = await signFile(original, DOWNLOAD_S, downloadName(row.display_name, row.mime))
  if ('url' in signed) return signedAnswer(request, signed.url)
  return signed.missing ? no(404, 'No such image') : no(502, 'The download could not be prepared')
}
