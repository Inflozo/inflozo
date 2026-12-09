import { supabaseAdmin } from '@/lib/supabase/server'
import { IDS_AT_ONCE } from '@/lib/assets'
import type { Added, AssetRow, Replaced } from './asset-upload'

/**
 * STORY 8.1 — THE ONE WRITE OF AN UPLOAD THE CALLER'S SESSION CANNOT MAKE, and since STORY 8.3 (DW-437) THE ONE WAY INTO THE BUCKET.
 *
 * The row: the client may read, rename and delete its own `assets` rows and may not insert one (`…complete_schema.sql:1063-1083`: a row
 * it could write is a size it could understate), so the service role writes what `server/asset-upload.ts` read off Storage itself —
 * through `add_asset`, which adds the account up and inserts in one step, within the limit it is handed.
 *
 * The bucket: no Storage policy admits a customer's own token (`20261209120100_assets_server_only.sql`), so every link signed, folder
 * listed and file removed is asked for here. NOTHING BELOW THIS SAYS WHOSE A FILE IS: the caller does, by the session's own id
 * (`asset-upload.ts`), or by a row RLS let it read (`canvas/route.ts`, and Story 8.4's delete, `asset-usage.ts`).
 *
 * STORY 8.4 — AND THE USAGE INDEX, `asset_usages`, which its owner may only read (AD-8): the service role writes it, from the ids
 * `asset-usage.ts` read off the project's stored docs on the caller's own session. `server-wiring.test.ts` holds this file to these.
 *
 * STORY 8.5 — and a replace's swap (`replace_asset`, as `add_asset` is), and the signing Download and Copy URL ask for, on a row the
 * caller's own session read.
 */
export const assetBucket = () => supabaseAdmin().storage.from('assets')

export async function addAsset(row: AssetRow, limit: number): Promise<Added> {
  const { data, error } = await supabaseAdmin().rpc('add_asset', { p_row: row, p_cap: limit })
  return error ? { code: error.code || 'unknown' } : (data as Added)
}

/** STORY 8.5 — a replace's one write: `replace_asset` swaps the row's files within the limit, under `add_asset`'s lock */
export async function replaceAsset(id: string, row: AssetRow, limit: number): Promise<Replaced> {
  const { data, error } = await supabaseAdmin().rpc('replace_asset', { p_id: id, p_row: row, p_cap: limit })
  return error ? { code: error.code || 'unknown' } : (data as Replaced)
}

/** STORY 8.5 — ONE FILE, SIGNED FOR `seconds`: Download's (60, named as an attachment) and Copy URL's (R-329's days). The caller has read
 *  the row on its own session and held the file to its own folder (`inFolder`). A file Storage does not hold is `missing` — a 404, never
 *  a 502 that invites retries (the canvas route's rule, by the same code). `download` is put on the URL here, once encoded: storage-js
 *  2.115.0 writes it through `URLSearchParams` and then `encodeURI` (read in its source), which encodes a non-ASCII name twice. */
export async function signFile(object: string, seconds: number, download?: string): Promise<{ url: string } | { missing: boolean }> {
  const { data, error } = await assetBucket().createSignedUrl(object, seconds)
  if (error || !data?.signedUrl) {
    const missing = (error as { code?: string } | null)?.code === 'NoSuchKey'
    if (!missing) console.error('assets: a file could not be signed', { code: (error as { code?: string } | null)?.code ?? error?.name })
    return { missing }
  }
  return { url: download === undefined ? data.signedUrl : `${data.signedUrl}&download=${encodeURIComponent(download)}` }
}

const chunks = <T>(all: readonly T[]): T[][] => Array.from({ length: Math.ceil(all.length / IDS_AT_ONCE) }, (_, n) => all.slice(n * IDS_AT_ONCE, (n + 1) * IDS_AT_ONCE))

/**
 * STORY 8.4 — ONE PROJECT'S ROWS OF THE INDEX, REWRITTEN: the owner's own images among `ids` are kept, those rows upserted, and only then
 * the project's other rows deleted — in that order no row that should be there is ever missing, and a foreign key never refuses a gone
 * id (an id of another account's, or one deleted before the read, is simply not kept). `userId` is the project's owner, as the caller's
 * session proved by reading its docs. False where any step failed: the index is then as it was, or fuller, never emptier.
 * ponytail: two rewrites of one project can finish in the wrong order; the later save's rewrite corrects it. Lock per project if seen.
 * ponytail (8.4's Review): an image deleted in the few milliseconds between the read and the upsert makes the foreign key refuse the
 * whole upsert, so this save's new rows wait for the project's next save. Retry once on `23503` if that is ever seen.
 */
export async function writeUsages(userId: string, projectId: string, ids: readonly string[]): Promise<boolean> {
  const db = supabaseAdmin()
  const kept: string[] = []
  for (const some of chunks(ids)) {
    const { data, error } = await db.from('assets').select('id').eq('user_id', userId).in('id', some)
    if (error) return failed('the images could not be read', error)
    kept.push(...(data as { id: string }[]).map((r) => r.id))
  }
  if (kept.length > 0) {
    const rows = kept.map((asset_id) => ({ asset_id, project_id: projectId, user_id: userId }))
    const { error } = await db.from('asset_usages').upsert(rows, { onConflict: 'asset_id,project_id' })
    if (error) return failed('the rows could not be written', error)
  }
  const { data: held, error } = await db.from('asset_usages').select('asset_id').eq('project_id', projectId)
  if (error) return failed('the rows could not be read', error)
  const stale = (held as { asset_id: string }[]).map((r) => r.asset_id).filter((id) => !kept.includes(id))
  for (const some of chunks(stale)) {
    const { error } = await db.from('asset_usages').delete().eq('project_id', projectId).in('asset_id', some)
    if (error) return failed('the rows could not be removed', error)
  }
  return true
}

/** STORY 8.4 — a delete's files, which the caller has already held to its own folder (`inFolder`). A name Storage does not hold is
 *  already gone, which is what was asked — and Storage says so with no error at all (executed at 8.4's Dev on the hosted project:
 *  `error: null, data: []`), so a second press after a half-done delete finishes. Any error is a failure: 8.4's Review dropped a
 *  "not found" match nobody had seen Storage answer, which would also have taken "Bucket not found" for done. */
export async function removeFiles(paths: readonly string[]): Promise<boolean> {
  if (paths.length === 0) return true
  const { error } = await assetBucket().remove([...paths])
  return error === null || failed('the files could not be removed', { code: error.name })
}

/** Logged by its code, never the message or an id: logs carry no user content */
function failed(what: string, error: { code?: string }): false {
  console.error(`assets: ${what}`, { code: error.code })
  return false
}
