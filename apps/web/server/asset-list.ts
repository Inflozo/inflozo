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

/** An image as a tile draws it and as a canvas does */
export type LibraryImage = Tile & OwnImage

/* STORY 8.4 — and where each is used: the index's rows, embedded and read on the same session, so RLS scopes them too. Their count is
   S10a's chip ("Used in 2 projects"); the index is written by the server alone (`server/asset-usage.ts`) and never read off a doc here. */
const COLUMNS = 'id, display_name, bytes, mime, w, renditions, created_at, asset_usages(project_id)'
type Row = Tile & { w: number | null; renditions: unknown; created_at: string; asset_usages: unknown[] | null }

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
  return rows.flatMap((row) => ownImages([row]).map((own) => ({ ...own, display_name: row.display_name, bytes: row.bytes, mime: row.mime, used: row.asset_usages?.length ?? 0 })))
}
