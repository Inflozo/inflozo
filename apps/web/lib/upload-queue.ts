import { useSyncExternalStore } from 'react'
import { ASSET_WORDS as W, IDS_AT_ONCE, QUIET_MS, refusal, toastOf } from '@/lib/assets'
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
}

const NOTHING: State = { owner: '', lines: [], added: [], landed: null, toast: null, said: [] }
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
  set({ added: state.added.filter((t) => t.id !== id), ...(state.toast?.tile === id ? { toast: null } : {}) })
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

    const answer = await post({ intent: 'done', owner, id: signed.id, hash, mime, w, h, name: name.slice(0, 255) })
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
  constructor(status: number) {
    super(`the library answered ${status}`)
    this.status = status
  }
}

const at = (route: 'upload' | 'list' | 'usage' | 'delete') => `${isApp(location.pathname) ? '/app' : ''}/assets/${route}`

/** STORY 8.2 — the account's library as it is now, newest first: every image, or those of `ids` */
export async function listImages(owner: string, ids?: readonly string[]): Promise<LibraryImage[]> {
  const answer = await fetch(`${at('list')}?${new URLSearchParams({ owner, ...(ids && { ids: ids.join() }) })}`, { signal: AbortSignal.timeout(QUIET_MS) })
  if (!answer.ok) throw new Answered(answer.status)
  return (await answer.json()).images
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
  const answer = await fetch(at('delete'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ owner, id }),
    signal: AbortSignal.timeout(QUIET_MS),
  })
  if (!answer.ok) throw new Answered(answer.status)
  const { room } = (await answer.json()) as { room?: Room }
  if (room) tellRoom(owner, room)
}

type Reply = { id: string; uploads: { key: string; url: string }[] } | { already: Tile }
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
  if (!answer.ok || reply === null) throw new Answered(answer.status)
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
