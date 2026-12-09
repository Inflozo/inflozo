import { supabaseAdmin } from '@/lib/supabase/server'
import type { Added, AssetRow } from './asset-upload'

/**
 * STORY 8.1 — THE ONE WRITE OF AN UPLOAD THE CALLER'S SESSION CANNOT MAKE, and since STORY 8.3 (DW-437) THE ONE WAY INTO THE BUCKET.
 *
 * The row: the client may read, rename and delete its own `assets` rows and may not insert one (`…complete_schema.sql:1063-1083`: a row
 * it could write is a size it could understate), so the service role writes what `server/asset-upload.ts` read off Storage itself —
 * through `add_asset`, which adds the account up and inserts in one step, within the limit it is handed.
 *
 * The bucket: no Storage policy admits a customer's own token (`20261209120100_assets_server_only.sql`), so every link signed, folder
 * listed and file removed is asked for here. NOTHING BELOW THIS SAYS WHOSE A FILE IS: the caller does, by the session's own id
 * (`asset-upload.ts`), or by a row RLS let it read (`canvas/route.ts`). `server-wiring.test.ts` holds this file to these two.
 */
export const assetBucket = () => supabaseAdmin().storage.from('assets')

export async function addAsset(row: AssetRow, limit: number): Promise<Added> {
  const { data, error } = await supabaseAdmin().rpc('add_asset', { p_row: row, p_cap: limit })
  return error ? { code: error.code || 'unknown' } : (data as Added)
}
