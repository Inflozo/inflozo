import { NextResponse, type NextRequest } from 'next/server'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { z } from '@/lib/zod'
import { TILE, type Tile } from '@/server/asset-upload'

/**
 * STORY 8.5 — S10d'S RENAME: `display_name` alone, written on the caller's own session — the one column its grant lets a tenant update,
 * on the rows RLS lets it see (`complete_schema.sql`), so another account's id is no row and a 404. Answers the tile as it now is, which
 * the page, the picker and the queue's `added` draw (`revise`). Signed out a 401, never a redirect.
 */

export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }
const no = (status: number, body: string) => new NextResponse(body, { status, headers })
// the upload's own bounds on a name (`AssetCall`)
const Call = z.object({ owner: z.uuid(), id: z.uuid(), name: z.string().trim().min(1).max(255) })

export async function POST(request: NextRequest) {
  const user = await currentUser()
  if (!user) return no(401, 'Not signed in')
  const call = Call.safeParse(await request.json().catch(() => null))
  if (!call.success) return no(400, 'Not a name')
  if (call.data.owner !== user.id) return no(401, 'Not signed in')
  const { data, error } = await (await supabaseServer()).from('assets').update({ display_name: call.data.name }).eq('id', call.data.id).select(TILE).maybeSingle<Tile>()
  if (error) {
    console.error('assets: an image could not be renamed', { code: error.code })
    return no(502, 'The image could not be renamed')
  }
  return data === null ? no(404, 'No such image') : NextResponse.json({ asset: data }, { headers })
}
