import { useSyncExternalStore } from 'react'
import { ASSET_WORDS as W, IDS_AT_ONCE, QUIET_MS, refusal, sourceMime, toastOf } from '@/lib/assets'
import { isFull, roomLeft, type Room } from '@/lib/plan'
import { prepareImage } from '@/lib/prepare-image'
import { roomNow, tellRoom } from '@/lib/room'
import { isApp } from '@/routing'
import type { LibraryImage } from '@/server/asset-list'
import type { Tile } from '@/server/asset-upload'
import type { Using } from '@/server/asset-usage'

/* ───────── STORY 8.1 — THE UPLOAD'S QUEUE. Story 8.2 moved it here, as it was, from the Assets page: the editor's Image Picker
   uploads through it too. */

/* THE QUEUE IS THE MODULE'S AND NOT THE PAGE'S, so it outlives a soft navigation: a customer who opens Sites while twenty photos
   go up loses none of them, and finds their lines again on the way back. One file at a time, whatever is added meanwhile. */

export type Line = {
  key: number
  file: File
  /** `failed` may be tried again; `said` has nothing left to do and stays until it is dismissed */
  step: 'waiting' | 'optimizing' | 'sending' | 'failed' | 'said'
  sent: number
  total: number
  words: string
  /** Try again was pressed: its button says so until the file lands (R-98) */
  again: boolean
  /** STORY 8.3 — it did not fit: the upgrade card stands under the lines while one says so */
  noRoom: boolean
}
export type State = {
  /** whose queue this is: another account signed in to the same tab starts with none of it */
  owner: string
  lines: readonly Line[]
  /** what this tab uploaded, newest first: drawn with the server's own list, which is never read again for it. Next makes a re-read
   *  that fails, the connection or the session gone, a whole navigation, and that would take every failed file with it */
  added: readonly Tile[]
  /** Story 8.2 — the last line to become an image, for the picker that is waiting for it */
  landed: { key: number; tile: Tile } | null
  toast: { words: string; sizes: string | null; tile: string } | null
  /** what the live region has said lately. A list, so two things said at once are both heard */
  said: readonly { key: number; words: string }[]
  /** Story 8.5 — the newest of each image this tab renamed or replaced (`revise`): the page and the picker draw it over what they read */
  revised: ReadonlyMap<string, Tile>
}

const NOTHING: State = { owner: '', lines: [], added: [], landed: null, toast: null, said: [], revised: new Map() }
let state = NOTHING
let keys = 0
let running = false
const readers = new Set<() => void>()

const set = (next: Partial<State>) => {
  state = { ...state, ...next }
  for (const read of readers) read()
}
const setLine = (key: number, next: Partial<Line>) => set({ lines: state.lines.map((l) => (l.key === key ? { ...l, ...next } : l)) })
const say = (words: string) => set({ said: [...state.said.slice(-9), { key: (keys += 1), words }] })
export const dropLine = (key: number) => set({ lines: state.lines.filter((l) => l.key !== key) })
const subscribe = (read: () => void) => {
  readers.add(read)
  return () => void readers.delete(read)
}

/** One account's queue, as it stands */
export function useUploads(owner: string): State {
  const all = useSyncExternalStore(subscribe, () => state, () => NOTHING)
  return all.owner === owner ? all : NOTHING
}
export const dropToast = () => set({ toast: null })

/** STORY 8.4 — the images this tab deleted: out of `added` here, and out of the picker's last read (`image-picker.tsx`'s `held`), which
 *  asks this. An id is never reused, so a set that only grows for as long as the tab lives is the whole of it. */
const forgotten = new Set<string>()
export const isForgotten = (id: string) => forgotten.has(id)
/** …and the toast's View, which has nowhere left to go */
export function forget(id: string) {
  forgotten.add(id)
  // (Story 8.5's Review) and out of `revised`, which a slot naming it would otherwise still draw
  set({ added: state.added.filter((t) => t.id !== id), revised: new Map([...state.revised].filter(([k]) => k !== id)), ...(state.toast?.tile === id ? { toast: null } : {}) })
}

/** Story 8.5's Review — how many times this tab has revised an image: a read begun before the last of them is older than it */
let revisions = 0
/** STORY 8.5 — an image this tab renamed or replaced, as the server answered it: over its tile in `added`, and in `revised`, which the page
 *  and the picker's last read are drawn through (`revisedOver`). Never read again for it, as an upload is not (8.1's Review); a read begun
 *  after it, which is newer, takes its place (`listImages`, Story 8.5's Review). */
export function revise(owner: string, tile: Tile) {
  if (state.owner !== owner) set({ ...NOTHING, owner })
  revisions += 1
  set({ revised: new Map([...state.revised, [tile.id, { ...state.revised.get(tile.id), ...tile }]]), added: state.added.map((t) => (t.id === tile.id ? { ...t, ...tile } : t)) })
}
/** …an image as it now is: what was read, with what this tab has since made of it */
export const revisedOver = <T extends Tile>(image: T, revised: ReadonlyMap<string, Tile>): T => {
  const now = revised.get(image.id)
  return now === undefined ? image : { ...image, ...now }
}

/** Answers the line of each file that will be sent: one refused on the spot is said, and no more */
export function add(files: readonly File[], owner: string, capMb: number): number[] {
  if (files.length === 0) return []
  if (state.owner !== owner) set({ ...NOTHING, owner })
  const lines = files.map((file): Line => {
    const words = refusal(file, capMb)
    return { key: (keys += 1), file, step: words === null ? 'waiting' : 'said', sent: 0, total: 0, words: words ?? '', again: false, noRoom: false }
  })
  const refused = lines.filter((l) => l.step === 'said').map((l) => l.words)
  set({ lines: [...state.lines, ...lines] })
  if (refused.length > 0) say(refused.join(' '))
  void run()
  return lines.filter((l) => l.step === 'waiting').map((l) => l.key)
}

export function tryAgain(key: number) {
  setLine(key, { step: 'waiting', again: true, sent: 0, total: 0 })
  void run()
}

/** The browser's own "leave?" warning: closing the tab now loses a file part-way */
const warn = (event: BeforeUnloadEvent) => event.preventDefault()

async function run() {
  if (running || waiting() === undefined) return
  running = true
  window.addEventListener('beforeunload', warn)
  set({ toast: null })
  const done: { name: string; from: number; to: number; tile: string }[] = []
  let { owner } = state
  for (let line = waiting(); line !== undefined; line = waiting()) {
    const tile = await upload(line)
    if (state.owner !== owner) done.length = 0
    owner = state.owner
    if (tile !== null) done.unshift({ name: line.file.name, from: line.file.size, to: tile.bytes, tile: tile.id })
  }
  running = false
  window.removeEventListener('beforeunload', warn)
  const [newest] = done
  if (newest !== undefined) set({ toast: { ...toastOf(done), tile: newest.tile } })
}

/** What held the keyboard's place is about to go — a line as its file lands, or Choose files as the first image does: it is kept on
 *  what comes instead, or on the heading where a search keeps that from being drawn, and never lost to the top */
function refocus(from: string, to: string) {
  if (document.getElementById(from)?.contains(document.activeElement)) requestAnimationFrame(() => (document.querySelector<HTMLElement>(to) ?? document.getElementById(HEADING))?.focus({ preventScroll: true }))
}

const waiting = () => state.lines.find((l) => l.step === 'waiting')

/** One file, from the browser's copy to a row. Its line is gone when it lands, and says why when it does not. */
async function upload({ key, file }: Line): Promise<Tile | null> {
  const { name } = file
  const { owner } = state
  // another account has taken this tab's queue meanwhile: nothing of this one's is put in it, and nothing more of this one's is sent
  const left = () => state.owner !== owner
  const ends = (step: 'failed' | 'said', words: string, noRoom = false) => {
    if (left()) return null
    refocus(lineId(key), `#${lineId(key)} button`)
    setLine(key, { step, words, again: false, noRoom })
    say(words)
    return null
  }
  const show = (tile: Tile) => {
    refocus(CHOOSE, `#${tileId(tile.id)}`)
    set({ added: [tile, ...state.added.filter((t) => t.id !== tile.id)], landed: { key, tile } })
  }
  // STORY 8.3 — A FULL LIBRARY REFUSES A FILE BEFORE IT IS OPTIMIZED, by the number the server last gave: one dropped, one tried again,
  // and every one behind the file that took the last of the room. Nothing here adds it up, and the server decides again.
  if (isFull(roomNow(owner))) return ends('said', W.full(name), true)
  let needs = 0
  try {
    setLine(key, { step: 'optimizing' })
    say(W.isOptimizing(name))
    const image = await prepareImage(file)
    if (typeof image === 'string') return ends('said', W[image](name))
    const { mime, w, h, hash, objects } = image
    needs = [...objects.values()].reduce((n, b) => n + b.size, 0)

    if (left()) return null
    const signed = await post({ intent: 'sign', owner, hash, mime, w, bytes: needs })
    if (left()) return null
    // an upload names no image it replaces, so `same` never answers it
    if ('same' in signed) return ends('said', W.already(name))
    if ('already' in signed) {
      show(signed.already)
      return ends('said', W.already(name))
    }
    setLine(key, { step: 'sending', total: needs })
    say(W.isUploading(name))
    let before = 0
    for (const { key: rendition, url } of signed.uploads) {
      const blob = objects.get(rendition) as Blob
      await put(url, blob, (sent) => setLine(key, { sent: before + sent }))
      before += blob.size
    }

    // Story 8.5 — and the customer's own file, which S10d's "optimized from JPG" and the size struck read
    const answer = await post({ intent: 'done', owner, id: signed.id, hash, mime, w, h, name: name.slice(0, 255), from: { mime: sourceMime(file), bytes: file.size } })
    if (left()) return null
    const tile = 'asset' in answer ? answer.asset : answer.already
    show(tile)
    if ('already' in answer) return ends('said', W.already(name))
    if (image.lost) ends('said', W.lost(name))
    else {
      refocus(lineId(key), `#${tileId(tile.id)}`)
      dropLine(key)
      say(W.isUploaded(name))
    }
    return tile
  } catch (error) {
    // it did not fit: its line says how much it needs and how much is left, and the files behind it go on, for a smaller one may fit
    const room = roomNow(owner)
    if (error instanceof Answered && error.status === 413 && room !== null) return ends('said', W.noRoom(name, needs, roomLeft(room)), true)
    const words = error instanceof Answered ? (error.status === 401 ? W.signedOut : error.status === 429 ? W.tooMany : null) : null
    if (words === null || left()) return ends('failed', W.failed(name))
    // the same answer awaits every file behind it, so none is worked on to hear it
    for (const behind of state.lines) if (behind.step === 'waiting') setLine(behind.key, { step: 'said', words, again: false })
    return ends('said', words)
  }
}

export class Answered extends Error {
  status: number
  /** Story 8.5 — what a refusal said, where it said something: a replace's 413 says what it adds (`more`) */
  body: unknown
  constructor(status: number, body: unknown = null) {
    super(`the library answered ${status}`)
    this.status = status
    this.body = body
  }
}

const at = (route: 'upload' | 'list' | 'usage' | 'delete' | 'rename' | 'link' | 'download') => `${isApp(location.pathname) ? '/app' : ''}/assets/${route}`

/** STORY 8.5 — Download's route for one image, which `followSigned` follows (7.23b's) */
export const downloadOf = (owner: string, id: string) => `${at('download')}?${new URLSearchParams({ owner, id })}`

/** One small call of the library's, answered with JSON or thrown as `Answered` */
async function send<T>(route: 'delete' | 'rename' | 'link', body: object): Promise<T> {
  const answer = await fetch(at(route), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(QUIET_MS),
  })
  if (!answer.ok) throw new Answered(answer.status)
  return (await answer.json()) as T
}

/** STORY 8.2 — the account's library as it is now, newest first: every image, or those of `ids` */
export async function listImages(owner: string, ids?: readonly string[]): Promise<LibraryImage[]> {
  const since = revisions
  const answer = await fetch(`${at('list')}?${new URLSearchParams({ owner, ...(ids && { ids: ids.join() }) })}`, { signal: AbortSignal.timeout(QUIET_MS) })
  if (!answer.ok) throw new Answered(answer.status)
  const images: LibraryImage[] = (await answer.json()).images
  // (Story 8.5's Review) A READ BEGUN AFTER THIS TAB'S LAST REVISION IS NEWER THAN IT, so it wins in `revised`: a rename or a replace made
  // elsewhere since is drawn by the page and the picker too, never covered by what this tab made earlier
  const newer = since === revisions && state.owner === owner ? images.filter((i) => state.revised.has(i.id)) : []
  if (newer.length > 0) set({ revised: new Map([...state.revised, ...newer.map((i) => [i.id, i] as const)]) })
  return images
}

/** STORY 8.4 — where one image is used: the index's projects and `also`'s (the ones this browser's own copy names it in), with their
 *  sections, in as many calls as `also` needs. Throws `Answered` on any refusal: a check that could not run offers no Delete. */
export async function usageOf(owner: string, id: string, also: readonly string[]): Promise<Using[]> {
  const found = new Map<string, Using>()
  for (let n = 0; n === 0 || n < also.length; n += IDS_AT_ONCE) {
    const some = also.slice(n, n + IDS_AT_ONCE)
    const answer = await fetch(`${at('usage')}?${new URLSearchParams({ owner, id, ...(some.length > 0 && { also: some.join() }) })}`, { signal: AbortSignal.timeout(QUIET_MS) })
    if (!answer.ok) throw new Answered(answer.status)
    for (const p of (await answer.json()).projects as Using[]) found.set(p.id, p)
  }
  return [...found.values()]
}

/** STORY 8.4 — one image deleted: its files, then its row (`assets/delete`). The answer's space is the meter's at once, as an upload's
 *  is; nothing here adds anything up. Throws `Answered` where it did not delete. */
export async function deleteImage(owner: string, id: string): Promise<void> {
  const { room } = await send<{ room?: Room }>('delete', { owner, id })
  if (room) tellRoom(owner, room)
}

/** STORY 8.5 — an image renamed (`assets/rename`), and the page, the picker and the queue told (`revise`). Throws `Answered`. */
export async function renameImage(owner: string, id: string, name: string): Promise<Tile> {
  const { asset } = await send<{ asset: Tile }>('rename', { owner, id, name })
  revise(owner, asset)
  return asset
}

/** STORY 8.5 — Copy URL's link (`assets/link`, R-329): anyone may open it for `SHARE_LINK_DAYS`. Throws `Answered`. */
export const linkOf = async (owner: string, id: string): Promise<string> => (await send<{ url: string }>('link', { owner, id })).url

/** STORY 8.5 — what a replace's window is told as it goes: "Optimizing…", then the bytes sent */
export type ReplaceStep = { step: 'optimizing' } | { step: 'sending'; sent: number; total: number }
/** …and how it ended: the image as it now is, or only the sentence to say — `gone` where the image itself is no more */
export type Replacement = { tile: Tile | null; words: string; gone?: boolean }

/**
 * STORY 8.5 — ONE IMAGE'S FILE REPLACED: the upload's own path (`upload`, above) naming the image it `replaces` — the same refusals, the
 * same optimisation and cleaning, the same signing into a fresh folder and the same look at what arrived — then the server's one swap.
 * Its own sentences, and no line in the queue: S10d says how it went. The image keeps its id and name; what it now is goes to the page,
 * the picker and the queue (`revise`), and the space the answer carried to the meter (`post`). A full library still replaces with a
 * smaller file: the server decides by what it adds.
 */
export async function replaceImage(owner: string, image: Tile, file: File, capMb: number, told: (step: ReplaceStep) => void): Promise<Replacement> {
  const { name } = file
  const said = (words: string): Replacement => ({ tile: null, words })
  const refused = refusal(file, capMb)
  if (refused !== null) return said(refused)
  // (Story 8.5's Review) the browser's own "leave?", as an upload's: closing the tab now drops the replace part-way. Its own listener, so an
  // upload's run ending meanwhile does not take it away
  const hold = (event: BeforeUnloadEvent) => event.preventDefault()
  window.addEventListener('beforeunload', hold)
  try {
    told({ step: 'optimizing' })
    const prepared = await prepareImage(file)
    if (typeof prepared === 'string') return said(W[prepared](name))
    const { mime, w, h, hash, objects } = prepared
    const total = [...objects.values()].reduce((n, b) => n + b.size, 0)
    const signed = await post({ intent: 'sign', owner, hash, mime, w, bytes: total, replaces: image.id })
    if ('same' in signed) return said(W.same(name))
    if ('already' in signed) return said(W.alreadyAs(name, signed.already.display_name))
    let before = 0
    told({ step: 'sending', sent: 0, total })
    for (const { key, url } of signed.uploads) {
      const blob = objects.get(key) as Blob
      await put(url, blob, (sent) => told({ step: 'sending', sent: before + sent, total }))
      before += blob.size
    }
    const answer = await post({ intent: 'done', owner, id: signed.id, hash, mime, w, h, name: image.display_name, replaces: image.id, from: { mime: sourceMime(file), bytes: file.size } })
    if ('already' in answer) return said(W.alreadyAs(name, answer.already.display_name))
    revise(owner, answer.asset)
    // an SVG whose code parts were taken out still replaces, and says so as an upload does
    return { tile: answer.asset, words: prepared.lost ? W.lost(name) : W.replaced(image.display_name) }
  } catch (error) {
    if (!(error instanceof Answered)) return said(W.notReplaced(image.display_name))
    if (error.status === 404) return { tile: null, words: W.gone(image.display_name), gone: true }
    const more = (error.body as { more?: unknown } | null)?.more
    const room = roomNow(owner)
    if (error.status === 413 && typeof more === 'number' && room !== null) return said(W.noRoomMore(name, more, roomLeft(room)))
    return said(error.status === 401 ? W.signedOutReplace : error.status === 429 ? W.tooMany : W.notReplaced(image.display_name))
  } finally {
    window.removeEventListener('beforeunload', hold)
  }
}

type Reply = { id: string; uploads: { key: string; url: string }[] } | { already: Tile } | { same: Tile }
type Row = { asset: Tile } | { already: Tile }
type Call = { owner: string } & Record<string, unknown>
async function post(call: { intent: 'sign' } & Call): Promise<Reply>
async function post(call: { intent: 'done' } & Call): Promise<Row>
async function post(call: Call): Promise<Reply | Row> {
  const answer = await fetch(at('upload'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(call),
    signal: AbortSignal.timeout(QUIET_MS),
  })
  // STORY 8.3 — the space as the answer leaves it, which the meter shows at once: a file that landed, and one there was no room for (413)
  const reply = answer.ok || answer.status === 413 ? ((await answer.json()) as (Reply | Row) & { room?: Room }) : null
  if (reply?.room) {
    // the picker's drop box goes as the library fills, and the keyboard's place with it is kept on the picker
    if (isFull(reply.room)) refocus(DROP, `#${HEADING}`)
    tellRoom(call.owner, reply.room)
  }
  if (!answer.ok || reply === null) throw new Answered(answer.status, reply)
  return reply
}

/** To Storage on its signed link. `XMLHttpRequest`, because `fetch` counts no bytes on the way up — and let go when they have not
 *  moved for `QUIET_MS`, since one file at a time means a stalled one holds up every file behind it. */
function put(url: string, blob: Blob, sent: (bytes: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    let quiet: number | undefined
    const moved = () => {
      window.clearTimeout(quiet)
      quiet = window.setTimeout(() => request.abort(), QUIET_MS)
    }
    request.open('PUT', url)
    request.setRequestHeader('content-type', blob.type)
    // an object is never written twice, so it may be kept as long as a cache likes
    request.setRequestHeader('cache-control', 'max-age=31536000')
    request.upload.onprogress = (event) => {
      moved()
      sent(event.loaded)
    }
    request.onload = () => (request.status === 200 ? resolve() : reject(new Error(`storage answered ${request.status}`)))
    request.onerror = request.onabort = () => reject(new Error('the connection was lost'))
    request.onloadend = () => window.clearTimeout(quiet)
    moved()
    request.send(blob)
  })
}

/** The ids both surfaces draw, so the keyboard's place can be kept on them: what a page or a picker is headed by, Choose files, the
 *  picker's drop box, an image, and a line */
export const HEADING = 'assets-heading'
export const CHOOSE = 'choose-files'
/** the Image Picker's drop box */
export const DROP = 'picker-drop'
export const tileId = (id: string) => `asset-${id}`
export const lineId = (key: number) => `upload-${key}`

/* ───────── FILES DRAGGED IN, for every surface that uploads. */

/** Files, and never dragged text or a link */
export const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

/** STORY 8.2 — a file let go where nothing takes it makes the browser open it in the app's place: here it does nothing */
export function refuseFiles(on: Window | Document = window) {
  const refuse = (event: Event) => holdsFiles(event as DragEvent) && event.preventDefault()
  on.addEventListener('dragover', refuse)
  on.addEventListener('drop', refuse)
  return () => {
    on.removeEventListener('dragover', refuse)
    on.removeEventListener('drop', refuse)
  }
}
