import type { SupabaseClient } from '@supabase/supabase-js'
import { ownImages, type OwnImage } from '../lib/canvas.ts'
import type { Tile } from './asset-upload.ts'

/**
 * STORY 8.2 — THE LIBRARY'S ONE READER: the Assets page, the Image Picker's list (`assets/list`) and the images an editor's docs
 * name. On the caller's own session, so RLS scopes it.
 *
 * THE WHOLE LIBRARY, ALWAYS. PostgREST answers a thousand rows at most and says how many there are, so it is asked for the rest until
 * it has answered them all. By id and never by a row's place: an image added or removed meanwhile moves every place after it, and one
 * would be read twice or never. A read that fails part-way is a failed read (null), never part of a library.
 */

/** An image as a tile draws it and as a canvas does. STORY 8.5 — and as S10d's facts read it: its height, when it was uploaded and last
 *  replaced, and the customer's own file before it was optimized (null on a row from before Story 8.5's migration). This reader always
 *  gives them; an image the picker learned from an upload's answer has none, and S10d reads it again before it draws them. */
export type Facts = { h: number | null; created_at: string; replaced_at: string | null; source_mime: string | null; source_bytes: number | null }
export type LibraryImage = Tile & OwnImage & Partial<Facts>

/* STORY 8.4 — and where each is used: the index's rows, embedded and read on the same session, so RLS scopes them too. Their count is
   S10a's chip ("Used in 2 projects"); the index is written by the server alone (`server/asset-usage.ts`) and never read off a doc here. */
const COLUMNS = 'id, display_name, bytes, mime, hash, w, h, renditions, created_at, replaced_at, source_mime, source_bytes, asset_usages(project_id)'
type Row = Tile & { w: number | null; h: number | null; renditions: unknown; created_at: string; replaced_at: string | null; source_mime: string | null; source_bytes: number | null; asset_usages: unknown[] | null }

/** Newest first — every image, or those of `ids` */
export async function readImages(db: SupabaseClient, ids?: readonly string[]): Promise<LibraryImage[] | null> {
  const rows: Row[] = []
  for (;;) {
    let read = db.from('assets').select(COLUMNS, { count: 'exact' }).order('id')
    if (ids !== undefined) read = read.in('id', ids)
    const last = rows.at(-1)
    if (last !== undefined) read = read.gt('id', last.id)
    const { data, error, count } = await read.returns<Row[]>()
    if (error || count === null) {
      console.error('assets: the library could not be read', { code: error?.code ?? 'uncounted' })
      return null
    }
    rows.push(...data)
    if (data.length === 0 || data.length >= count) break
  }
  // both are text Postgres writes in one form, so they compare as they sort there
  rows.sort((a, b) => (a.created_at === b.created_at ? (a.id < b.id ? 1 : -1) : a.created_at < b.created_at ? 1 : -1))
  return rows.flatMap((row) =>
    ownImages([row]).map((own) => ({
      ...own, display_name: row.display_name, bytes: row.bytes, mime: row.mime, used: row.asset_usages?.length ?? 0,
      h: row.h, created_at: row.created_at, replaced_at: row.replaced_at, source_mime: row.source_mime, source_bytes: row.source_bytes,
    })),
  )
}
