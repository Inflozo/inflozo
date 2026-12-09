import type { SupabaseClient } from '@supabase/supabase-js'
import { MAX_EDGE, objectNames, SOURCE_MIMES, STALE_UPLOAD_MS, STORED_MIMES, UPLOADS_PER_HOUR } from '../lib/assets.ts'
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
 * enough here"). STORY 8.5 — and the customer's own file's type and size (`from`), which only S10d's facts read.
 *
 * STORY 8.5 — A REPLACE IS THIS SAME UPLOAD, NAMING THE IMAGE IT `replaces`: the same optimisation in the browser, the same signing into a
 * FRESH `{userId}/{newId}/` folder (a stored object is never written twice), and the same look at what arrived. Then one locked swap of the
 * row's files (`replace_asset`, under `add_asset`'s lock), within the plan with the old files counted out. The row keeps its id and name,
 * so every page that names it gets the new file and `asset_usages` is untouched; the old files are named by no row from then on, and the
 * nightly pass takes them a day after they were made (AD-32). The image read on the caller's session, so another account's id is a 404.
 */

/** The columns a tile is drawn from. STORY 8.5 — and its hash, which every address of its picture carries (`hashParam`), so a replaced
 *  file is a new address */
export const TILE = 'id, display_name, bytes, mime, hash'
/** `used` (Story 8.4): how many projects the usage index says place it — the library's read gives it; an upload's answer, a new image
 *  used nowhere yet, does not */
export type Tile = { id: string; display_name: string; bytes: number; mime: string; hash: string; used?: number }

const px = z.number().int().min(1).max(100_000).nullable()
// `owner` is whose library the page was drawn for: another tab may have signed in to somebody else's since. STORY 8.5 — `replaces`, the
// image whose file this is to become
const image = { owner: z.uuid(), hash: z.string().regex(/^[0-9a-f]{64}$/), mime: z.enum(STORED_MIMES), w: px, replaces: z.uuid().optional() }

/** THE ONE SCHEMA of the boundary. A WebP says how wide it is, inside the cap: the width decides which objects must be there. */
export const AssetCall = z
  .discriminatedUnion('intent', [
    // what all of its files will weigh
    z.object({ intent: z.literal('sign'), ...image, bytes: z.number().int().min(1) }),
    // STORY 8.5 — `from`, the customer's own file before it was optimized (S10d's "optimized from JPG", and the size struck). Optional:
    // a tab opened before this deploy still uploads, and its row simply knows no source, as every row before the migration
    z.object({
      intent: z.literal('done'), ...image, h: px, id: z.uuid(), name: z.string().trim().min(1).max(255),
      from: z.object({ mime: z.enum(SOURCE_MIMES), bytes: z.number().int().min(1) }).optional(),
    }),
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
  /** Story 8.5 — the customer's own file; null where the browser did not say */
  source_mime: string | null
  source_bytes: number | null
}

/** `add_asset`'s answer: whether the row was written, within the limit, and the account's total as it then stands — or the Postgres
 *  code it was refused with */
export type Added = { added: boolean; used: number } | { code: string }
/** STORY 8.5 — `replace_asset`'s: no such image of this account's, or whether it fitted and the total as it then stands — or the code */
export type Replaced = { gone: true } | { replaced: boolean; used: number } | { code: string }

export type AssetWorld = {
  /** the caller's own session: its rows, and its total */
  db: SupabaseClient
  userId: string
  /** the caller's plan, READ OR IT THROWS (`strictPlan`): one that could not be read is never Free here */
  plan: () => Promise<PlanId>
  /** the bucket, and the one insert: the service role's both (`server/asset-io.ts`) */
  bucket: Pick<ReturnType<SupabaseClient['storage']['from']>, 'createSignedUploadUrl' | 'list' | 'remove'>
  add: (row: AssetRow, limit: number) => Promise<Added>
  /** Story 8.5 — the swap, the service role's too */
  replace: (id: string, row: AssetRow, limit: number) => Promise<Replaced>
}

export type AssetAnswer =
  | { status: 200; body: { id: string; uploads: { key: string; url: string }[] } | { already: Tile; room?: Room } | { asset: Tile; room?: Room } | { same: Tile } }
  // Story 8.5 — `more`, a replace's: what it adds once the old files are counted out
  | { status: 413; body: { room: Room; more?: number } }
  | { status: 401 | 404 | 409 | 429 | 502; body: null }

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

/** What stops one more image this hour; null when nothing does. STORY 8.5 — an image replaced in the hour counts too.
 *  ponytail: two counts, so one image made and replaced within the hour counts twice, on the safe side; one replaced again and again
 *  counts once, for `replaced_at` is its last (DW-440 owns that bound) */
async function tooMany(db: SupabaseClient, userId: string): Promise<AssetAnswer | null> {
  const since = new Date(Date.now() - HOUR_MS).toISOString()
  const counts = await Promise.all((['created_at', 'replaced_at'] as const).map((column) => db.from('assets').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte(column, since)))
  const failed = counts.find((c) => c.error || c.count === null)
  if (failed) return unread('the hour could not be counted', failed.error)
  return counts.reduce((n, c) => n + (c.count as number), 0) >= UPLOADS_PER_HOUR ? { status: 429, body: null } : null
}

async function sign(world: AssetWorld, call: Extract<AssetCall, { intent: 'sign' }>): Promise<AssetAnswer> {
  const { db, userId, bucket } = world
  const full = await tooMany(db, userId)
  if (full !== null) return full

  const [held, room, old] = await Promise.all([tileWhere(db, userId, 'hash', call.hash), readRoom(world), call.replaces === undefined ? null : rowOf(db, userId, call.replaces)])
  if ('error' in held) return unread('the library could not be read', held.error)
  // STORY 8.5 — the image a replace names, on the caller's own session: another account's, or one deleted meanwhile, is no row
  if (old !== null && 'error' in old) return unread('the image could not be read', old.error)
  const was = old?.row
  if (was === null) return { status: 404, body: null }
  // its own file again: nothing changes, and nothing is signed for
  if (was !== undefined && was.hash === call.hash) return { status: 200, body: { same: tileOf(was) } }
  // there already comes first: it needs no room
  if (held.tile !== null) return { status: 200, body: { already: held.tile, ...(room && { room }) } }
  if (room === null) return { status: 502, body: null }
  // a replace needs room for what it adds and no more: its old files are counted out (`replace_asset` decides it again)
  const more = call.bytes - (was?.stored_bytes ?? 0)
  if (more > roomLeft(room)) return { status: 413, body: { room, ...(was !== undefined && { more }) } }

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

async function done({ db, userId, plan, bucket, add, replace }: AssetWorld, call: Extract<AssetCall, { intent: 'done' }>): Promise<AssetAnswer> {
  const { id, mime, w, h, hash, name, replaces } = call
  const folder = `${userId}/${id}`
  // FIRST, whether this call has been answered already (its answer was lost, and it was sent twice): a row's objects are its
  // own, and nothing below may empty them. STORY 8.5 — a replace's is answered once its image's files are in this upload's folder.
  const answered = await answeredFor(db, userId, folder, replaces ?? id, replaces !== undefined)
  if ('status' in answered) return answered
  // with the space as it stands, for the first answer, which carried it, was the one lost (Story 8.3's Review)
  if (answered.tile !== null) {
    const room = await readRoom({ db, plan })
    return { status: 200, body: { asset: answered.tile, ...(room && { room }) } }
  }
  const old = answered.old
  // STORY 8.5 — AND A FOLDER ANOTHER ROW ALREADY NAMES IS NO UPLOAD'S. Since a replace, a row's files need not be in its own id's folder,
  // so a call naming such a folder would put a second row on the first's files, and one's delete would take the other's. Nothing is
  // emptied: they are that row's.
  // (Story 8.5's Review) Unless that row is this call's own image: the same last call sent twice at once, the first's write landing between
  // this one's two reads, is answered as a call sent twice is.
  const taken = await db.from('assets').select(`${TILE}, path, stored_bytes`).eq('user_id', userId).like('path', `${folder}/%`).limit(1).maybeSingle<Held>()
  if (taken.error) return unread('the library could not be read', taken.error)
  if (taken.data !== null && taken.data.id !== (replaces ?? id)) return { status: 409, body: null }
  if (taken.data !== null) {
    const room = await readRoom({ db, plan })
    return { status: 200, body: { asset: tileOf(taken.data), ...(room && { room }) } }
  }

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
  const stored_bytes = names.reduce((n, o) => n + (sizes.get(o) as number), 0)
  // `path` is the original's, always (DW-439's check): one map writes both
  const row = { id: old?.id ?? id, user_id: userId, path: original, display_name: name, bytes, stored_bytes, mime, w, h, hash, renditions, source_mime: call.from?.mime ?? null, source_bytes: call.from?.bytes ?? null }
  if (old !== null) return swapped(await replace(old.id, row, storageBytes(known)), { db, userId, folder, known, old, empty, stored: stored_bytes, asset: { id: old.id, display_name: old.display_name, bytes, mime, hash } })
  const written = await add(row, storageBytes(known))
  if ('code' in written && written.code !== '23505') return unread('a row could not be written', written)
  const room = 'code' in written ? null : { plan: known, used: written.used }
  if (room !== null && 'added' in written && written.added) return { status: 200, body: { asset: { id, display_name: name, bytes, mime, hash }, room } }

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

/** STORY 8.5 — the swap's answer. A refusal is believed only once the image is seen NOT to name this folder: the same last call sent twice
 *  at once may find the first already took it, and emptying the folder then would take the image's own files. */
async function swapped(
  answer: Replaced,
  { db, userId, folder, known, old, empty, asset, stored }: { db: SupabaseClient; userId: string; folder: string; known: PlanId; old: Held; empty: () => Promise<void>; asset: Tile; stored: number },
): Promise<AssetAnswer> {
  const room = 'used' in answer ? { room: { plan: known, used: answer.used } } : {}
  if ('replaced' in answer && answer.replaced) return { status: 200, body: { asset, room: { plan: known, used: answer.used } } }
  if ('code' in answer && answer.code !== '23505') return unread('a row could not be replaced', answer)
  const now = await rowOf(db, userId, old.id)
  if ('error' in now) return unread('the image could not be read', now.error)
  if (now.row?.path.startsWith(`${folder}/`)) return { status: 200, body: { asset: tileOf(now.row), ...room } }
  // the hash another of the account's images holds: that one stays, as an upload's does
  if ('code' in answer) {
    const other = await tileWhere(db, userId, 'hash', asset.hash)
    if ('error' in other) return unread('the library could not be read', other.error)
    await empty()
    return other.tile === null ? { status: 409, body: null } : { status: 200, body: { already: other.tile } }
  }
  await empty()
  if ('gone' in answer || now.row === null) return { status: 404, body: null }
  return { status: 413, body: { room: { plan: known, used: answer.used }, more: stored - now.row.stored_bytes } }
}

/** A row's tile and what a replace needs of it: where its files are, and what they weigh */
type Held = Tile & { path: string; stored_bytes: number }
const tileOf = ({ path: _, stored_bytes: __, ...tile }: Held): Tile => tile
async function rowOf(db: SupabaseClient, userId: string, id: string): Promise<{ error: { code?: string } } | { row: Held | null }> {
  const { data, error } = await db.from('assets').select(`${TILE}, path, stored_bytes`).eq('user_id', userId).eq('id', id).limit(1).maybeSingle<Held>()
  return error ? { error } : { row: data }
}

/** Whether the last call was answered already: an upload's by its row, a replace's by its image naming this folder. A replace's image
 *  that is no row is a 404; otherwise its row comes back as `old`, for the swap. */
async function answeredFor(db: SupabaseClient, userId: string, folder: string, id: string, replacing: boolean): Promise<AssetAnswer | { tile: Tile | null; old: Held | null }> {
  if (!replacing) {
    const made = await tileWhere(db, userId, 'id', id)
    return 'error' in made ? unread('the library could not be read', made.error) : { tile: made.tile, old: null }
  }
  const old = await rowOf(db, userId, id)
  if ('error' in old) return unread('the image could not be read', old.error)
  if (old.row === null) return { status: 404, body: null }
  return old.row.path.startsWith(`${folder}/`) ? { tile: tileOf(old.row), old: null } : { tile: null, old: old.row }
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
