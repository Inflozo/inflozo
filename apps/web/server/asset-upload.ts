import type { SupabaseClient } from '@supabase/supabase-js'
import { MAX_EDGE, objectNames, STALE_UPLOAD_MS, STORED_MIMES, UPLOADS_PER_HOUR } from '../lib/assets.ts'
import { roomLeft, storageBytes, type PlanId, type Room } from '../lib/plan.ts'
import { z } from '../lib/zod.ts'

/**
 * STORY 8.1 — THE UPLOAD'S TWO CALLS, over a world it is handed, so `asset-upload.test.ts` runs every row of the spec's matrix over a
 * fake. The bytes are never here: the browser sends them to Storage itself, on the links `sign` answers (AD-13), and `done` looks at
 * what arrived before the row is written (AD-8).
 *
 * THE FOLDER IS THE CALLER'S OWN, ALWAYS: `{userId}/{assetId}/…`, the user id the session's and never the body's. So an id that is
 * somebody else's names a folder that is empty, and no forged call can read, count or empty another account's. THAT IS THE WHOLE OF IT
 * since Story 8.3: the bucket is the server's alone (DW-437), and nothing under this stops a wrong path as RLS once did.
 *
 * THE PLAN'S LIMIT IS DECIDED HERE, TWICE (Story 8.3, FR-K3): before anything is signed for, by the size the browser says; and where
 * the row is written, by the size Storage says, in one step no second call can slip past (`add_asset`). Each answer that ends an
 * upload carries the space as it then stands, which is the number the meter shows.
 *
 * What the browser is believed about: the hash and the width, for their shape alone, and each object's type, which Storage keeps as
 * the sender said it. A false one breaks only its sender's theme. Nothing here reads a byte (the spec, "Why the browser's cleaning is
 * enough here").
 */

/** The columns a tile is drawn from */
const TILE = 'id, display_name, bytes, mime'
/** `used` (Story 8.4): how many projects the usage index says place it — the library's read gives it; an upload's answer, a new image
 *  used nowhere yet, does not */
export type Tile = { id: string; display_name: string; bytes: number; mime: string; used?: number }

const px = z.number().int().min(1).max(100_000).nullable()
// `owner` is whose library the page was drawn for: another tab may have signed in to somebody else's since
const image = { owner: z.uuid(), hash: z.string().regex(/^[0-9a-f]{64}$/), mime: z.enum(STORED_MIMES), w: px }

/** THE ONE SCHEMA of the boundary. A WebP says how wide it is, inside the cap: the width decides which objects must be there. */
export const AssetCall = z
  .discriminatedUnion('intent', [
    // what all of its files will weigh
    z.object({ intent: z.literal('sign'), ...image, bytes: z.number().int().min(1) }),
    z.object({ intent: z.literal('done'), ...image, h: px, id: z.uuid(), name: z.string().trim().min(1).max(255) }),
  ])
  .refine((call) => call.mime === 'image/svg+xml' || (call.w !== null && call.w <= MAX_EDGE))
export type AssetCall = z.infer<typeof AssetCall>

/** The row, in the shape Story 7.29's `readPictures` reads (AD-12's contract) */
export type AssetRow = {
  id: string
  user_id: string
  path: string
  display_name: string
  bytes: number
  stored_bytes: number
  mime: string
  w: number | null
  h: number | null
  hash: string
  renditions: Record<string, string>
}

/** `add_asset`'s answer: whether the row was written, within the limit, and the account's total as it then stands — or the Postgres
 *  code it was refused with */
export type Added = { added: boolean; used: number } | { code: string }

export type AssetWorld = {
  /** the caller's own session: its rows, and its total */
  db: SupabaseClient
  userId: string
  /** the caller's plan, READ OR IT THROWS (`strictPlan`): one that could not be read is never Free here */
  plan: () => Promise<PlanId>
  /** the bucket, and the one insert: the service role's both (`server/asset-io.ts`) */
  bucket: Pick<ReturnType<SupabaseClient['storage']['from']>, 'createSignedUploadUrl' | 'list' | 'remove'>
  add: (row: AssetRow, limit: number) => Promise<Added>
}

export type AssetAnswer =
  | { status: 200; body: { id: string; uploads: { key: string; url: string }[] } | { already: Tile; room?: Room } | { asset: Tile; room?: Room } }
  | { status: 413; body: { room: Room } }
  | { status: 401 | 409 | 429 | 502; body: null }

/** STORY 8.3 — the caller's image space, or null where either half could not be read: its failure is logged, and never guessed at */
export async function readRoom({ db, plan }: Pick<AssetWorld, 'db' | 'plan'>): Promise<Room | null> {
  const [known, { data, error }] = await Promise.all([plan().catch(() => null), db.rpc('assets_used')])
  if (error) console.error('assets: the space used could not be read', { code: error.code })
  return known === null || error || typeof data !== 'number' ? null : { plan: known, used: data }
}

export async function answerAsset(world: AssetWorld, call: AssetCall): Promise<AssetAnswer> {
  // the account the page belongs to is signed out, and its images go in nobody else's library
  if (call.owner !== world.userId) return { status: 401, body: null }
  return call.intent === 'sign' ? sign(world, call) : done(world, call)
}

const HOUR_MS = 60 * 60 * 1000

/** What stops one more image this hour; null when nothing does */
async function tooMany(db: SupabaseClient, userId: string): Promise<AssetAnswer | null> {
  const { count, error } = await db
    .from('assets')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', new Date(Date.now() - HOUR_MS).toISOString())
  if (error || count === null) return unread('the hour could not be counted', error)
  return count >= UPLOADS_PER_HOUR ? { status: 429, body: null } : null
}

async function sign(world: AssetWorld, call: Extract<AssetCall, { intent: 'sign' }>): Promise<AssetAnswer> {
  const { db, userId, bucket } = world
  const full = await tooMany(db, userId)
  if (full !== null) return full

  const [held, room] = await Promise.all([tileWhere(db, userId, 'hash', call.hash), readRoom(world)])
  if ('error' in held) return unread('the library could not be read', held.error)
  // there already comes first: it needs no room
  if (held.tile !== null) return { status: 200, body: { already: held.tile, ...(room && { room }) } }
  if (room === null) return { status: 502, body: null }
  if (call.bytes > roomLeft(room)) return { status: 413, body: { room } }

  const id = crypto.randomUUID()
  const uploads = await Promise.all(
    Object.entries(objectNames(call.mime, call.w)).map(async ([key, name]) => {
      const { data, error } = await bucket.createSignedUploadUrl(`${userId}/${id}/${name}`)
      if (error) console.error('assets: an upload could not be signed', { code: error.name })
      return { key, url: data?.signedUrl ?? null }
    }),
  )
  if (!uploads.every((u): u is { key: string; url: string } => u.url !== null)) return { status: 502, body: null }
  return { status: 200, body: { id, uploads } }
}

async function done({ db, userId, plan, bucket, add }: AssetWorld, call: Extract<AssetCall, { intent: 'done' }>): Promise<AssetAnswer> {
  const { id, mime, w, h, hash, name } = call
  // FIRST, whether this call has been answered already (its answer was lost, and it was sent twice): a row's objects are its
  // own, and nothing below may empty them
  const made = await tileWhere(db, userId, 'id', id)
  if ('error' in made) return unread('the library could not be read', made.error)
  // with the space as it stands, for the first answer, which carried it, was the one lost (Story 8.3's Review)
  if (made.tile !== null) {
    const room = await readRoom({ db, plan })
    return { status: 200, body: { asset: made.tile, ...(room && { room }) } }
  }

  const folder = `${userId}/${id}`
  const { data: stored, error } = await bucket.list(folder)
  if (error || stored === null) return unread('a folder could not be listed', error)
  const empty = async () => {
    if (stored.length === 0) return
    const { error } = await bucket.remove(stored.map((o) => `${folder}/${o.name}`))
    if (error) console.error('assets: a folder could not be emptied', { code: error.name })
  }

  // EXACTLY WHAT WAS PROMISED — each object the width and the type call for, of that type, and nothing else beside them
  const promised = objectNames(mime, w)
  const sizes = new Map(stored.filter((o) => o.metadata?.mimetype === mime && Number(o.metadata.size) > 0).map((o) => [o.name, Number(o.metadata?.size)]))
  const names = Object.values(promised)
  // and none of them old enough for the nightly pass to be taking it now, which would leave a row naming nothing (Story 8.3). A date
  // that cannot be read is old: the guard is against a loss, so it fails closed (Story 8.3's Review)
  const stale = stored.some((o) => !(Date.parse(o.created_at ?? '') >= Date.now() - STALE_UPLOAD_MS))
  if (stale || stored.length !== names.length || !names.every((n) => sizes.has(n))) {
    await empty()
    return { status: 409, body: null }
  }

  // AND AGAIN WHERE THE ROW IS WRITTEN: signing writes none, so any number may be signed for before the first is counted
  const full = await tooMany(db, userId)
  if (full !== null) {
    if (full.status === 429) await empty()
    return full
  }

  // its failure is logged by its own read, and the objects stay: Try again starts afresh
  const known = await plan().catch(() => null)
  if (known === null) return { status: 502, body: null }

  const renditions = Object.fromEntries(Object.entries(promised).map(([key, n]) => [key, `${folder}/${n}`]))
  const original = renditions.original as string
  const bytes = sizes.get(promised.original as string) as number
  const row = { id, user_id: userId, path: original, display_name: name, bytes, stored_bytes: names.reduce((n, o) => n + (sizes.get(o) as number), 0), mime, w, h, hash, renditions }
  const written = await add(row, storageBytes(known))
  if ('code' in written && written.code !== '23505') return unread('a row could not be written', written)
  const room = 'code' in written ? null : { plan: known, used: written.used }
  if (room !== null && 'added' in written && written.added) return { status: 200, body: { asset: { id, display_name: name, bytes, mime }, room } }

  // taken meanwhile: by this same call sent twice, or by the same image from another tab, whose copy is the one that stays. ASKED
  // BEFORE A REFUSAL FOR ROOM IS BELIEVED: the second of two may find none left because the first took it, and emptying the folder
  // then would take a row's own files
  for (const [column, value] of [['id', id], ['hash', hash]] as const) {
    const other = await tileWhere(db, userId, column, value)
    if ('error' in other) return unread('the library could not be read', other.error)
    if (other.tile === null) continue
    if (column === 'id') return { status: 200, body: { asset: other.tile, ...(room && { room }) } }
    await empty()
    return { status: 200, body: { already: other.tile, ...(room && { room }) } }
  }
  await empty()
  return room === null ? { status: 409, body: null } : { status: 413, body: { room } }
}

async function tileWhere(db: SupabaseClient, userId: string, column: 'id' | 'hash', value: string): Promise<{ error: { code?: string } } | { tile: Tile | null }> {
  const { data, error } = await db.from('assets').select(TILE).eq('user_id', userId).eq(column, value).limit(1).maybeSingle<Tile>()
  return error ? { error } : { tile: data }
}

/** Logged by its code, never the message or an id: logs carry no user content */
function unread(what: string, error: { code?: string; name?: string } | null): AssetAnswer {
  console.error(`assets: ${what}`, { code: error?.code ?? error?.name })
  return { status: 502, body: null }
}
