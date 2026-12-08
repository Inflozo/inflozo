import { supabaseAdmin } from '@/lib/supabase/server'
import type { AssetRow } from './asset-upload'

/**
 * STORY 8.1 — THE ONE WRITE OF AN UPLOAD THE CALLER'S SESSION CANNOT MAKE. The client may read, rename and delete its own `assets`
 * rows and may not insert one (`…complete_schema.sql:1063-1083`: a row it could write is a size it could understate), so the
 * service role inserts what `server/asset-upload.ts` read off Storage itself. Everything else an upload reads, signs or removes is
 * on the caller's own session, under `assets_owner` — `server-wiring.test.ts` holds this file to the insert.
 */
export async function insertAsset(row: AssetRow): Promise<string | null> {
  const { error } = await supabaseAdmin().from('assets').insert(row)
  return error ? error.code || 'unknown' : null
}
