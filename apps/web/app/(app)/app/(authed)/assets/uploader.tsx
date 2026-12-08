'use client'

import { memo, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Banner } from '@/components/kit/banner'
import { Button, IconButton } from '@/components/kit/button'
import { Upload, X } from '@/components/kit/icons'
import { Progress } from '@/components/kit/loading'
import { BusyLabel } from '@/components/kit/submit'
import { Toast } from '@/components/kit/toast'
import { UploadButton } from '@/components/shell/shell'
import { ACCEPT, ASSET_FILES, ASSET_WORDS as W, bytesLabel, QUIET_MS, refusal, toastOf } from '@/lib/assets'
import { prepareImage } from '@/lib/prepare-image'
import { isApp } from '@/routing'
import type { Tile } from '@/server/asset-upload'

/* ───────── STORY 8.1 — THE LIBRARY AND ITS UPLOAD: S10a with images, D8d with none, S10b while files are dragged over.

   Undrawn, so extrapolated (R-74): the progress lines, the Kit's `Progress` in a Kit card above the tiles; and 390, two tiles
   across under S3's full-width button. */

/* THE QUEUE IS THE MODULE'S AND NOT THE PAGE'S, so it outlives a soft navigation: a customer who opens Sites while twenty photos
   go up loses none of them, and finds their lines again on the way back. One file at a time, whatever is added meanwhile. */

type Line = {
  key: number
  file: File
  /** `failed` may be tried again; `said` has nothing left to do and stays until it is dismissed */
  step: 'waiting' | 'optimizing' | 'sending' | 'failed' | 'said'
  sent: number
  total: number
  words: string
  /** Try again was pressed: its button says so until the file lands (R-98) */
  again: boolean
}
type State = {
  /** whose queue this is: another account signed in to the same tab starts with none of it */
  owner: string
  lines: readonly Line[]
  /** what this tab uploaded, newest first: drawn with the server's own list, which is never read again for it. Next makes a re-read
   *  that fails, the connection or the session gone, a whole navigation, and that would take every failed file with it */
  added: readonly Tile[]
  toast: { words: string; sizes: string | null; tile: string } | null
  /** what the live region has said lately. A list, so two things said at once are both heard */
  said: readonly { key: number; words: string }[]
}

const NOTHING: State = { owner: '', lines: [], added: [], toast: null, said: [] }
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
const dropLine = (key: number) => set({ lines: state.lines.filter((l) => l.key !== key) })
const subscribe = (read: () => void) => {
  readers.add(read)
  return () => void readers.delete(read)
}

function add(files: readonly File[], owner: string, capMb: number) {
  if (files.length === 0) return
  if (state.owner !== owner) set({ ...NOTHING, owner })
  const lines = files.map((file): Line => {
    const words = refusal(file, capMb)
    return { key: (keys += 1), file, step: words === null ? 'waiting' : 'said', sent: 0, total: 0, words: words ?? '', again: false }
  })
  const refused = lines.filter((l) => l.step === 'said').map((l) => l.words)
  set({ lines: [...state.lines, ...lines] })
  if (refused.length > 0) say(refused.join(' '))
  void run()
}

function tryAgain(key: number) {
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
 *  what comes instead, never lost to the top */
function refocus(from: string, to: string) {
  if (document.getElementById(from)?.contains(document.activeElement)) requestAnimationFrame(() => document.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }))
}

const waiting = () => state.lines.find((l) => l.step === 'waiting')

/** One file, from the browser's copy to a row. Its line is gone when it lands, and says why when it does not. */
async function upload({ key, file }: Line): Promise<Tile | null> {
  const { name } = file
  const { owner } = state
  // another account has taken this tab's queue meanwhile: nothing of this one's is put in it, and nothing more of this one's is sent
  const left = () => state.owner !== owner
  const ends = (step: 'failed' | 'said', words: string) => {
    if (left()) return null
    refocus(lineId(key), `#${lineId(key)} button`)
    setLine(key, { step, words, again: false })
    say(words)
    return null
  }
  const show = (tile: Tile) => {
    refocus(CHOOSE, `#${tileId(tile.id)}`)
    set({ added: [tile, ...state.added.filter((t) => t.id !== tile.id)] })
  }
  try {
    setLine(key, { step: 'optimizing' })
    say(W.isOptimizing(name))
    const image = await prepareImage(file)
    if (typeof image === 'string') return ends('said', W[image](name))
    const { mime, w, h, hash, objects } = image

    if (left()) return null
    const signed = await post({ intent: 'sign', owner, hash, mime, w })
    if (left()) return null
    if ('already' in signed) {
      show(signed.already)
      return ends('said', W.already(name))
    }
    setLine(key, { step: 'sending', total: [...objects.values()].reduce((n, b) => n + b.size, 0) })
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
    const words = error instanceof Answered ? (error.status === 401 ? W.signedOut : error.status === 429 ? W.tooMany : null) : null
    if (words === null || left()) return ends('failed', W.failed(name))
    // the same answer awaits every file behind it, so none is worked on to hear it
    for (const behind of state.lines) if (behind.step === 'waiting') setLine(behind.key, { step: 'said', words, again: false })
    return ends('said', words)
  }
}

class Answered extends Error {
  status: number
  constructor(status: number) {
    super(`the upload route answered ${status}`)
    this.status = status
  }
}

type Reply = { id: string; uploads: { key: string; url: string }[] } | { already: Tile }
type Row = { asset: Tile } | { already: Tile }
async function post(call: { intent: 'sign' } & Record<string, unknown>): Promise<Reply>
async function post(call: { intent: 'done' } & Record<string, unknown>): Promise<Row>
async function post(call: Record<string, unknown>): Promise<Reply | Row> {
  const answer = await fetch(`${isApp(location.pathname) ? '/app' : ''}/assets/upload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(call),
    signal: AbortSignal.timeout(QUIET_MS),
  })
  if (!answer.ok) throw new Answered(answer.status)
  return answer.json()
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

/* ───────────────────────────── the page ───────────────────────────── */

export function Library({ owner, images, pictures, capMb }: { owner: string; images: readonly Tile[] | null; pictures: string; capMb: number }) {
  const all = useSyncExternalStore(subscribe, () => state, () => NOTHING)
  const { lines, added, toast, said } = all.owner === owner ? all : NOTHING
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  // a toast is for who is looking: coming back to the page is not a second upload
  useEffect(() => () => set({ toast: null }), [])

  /* FILES, DRAGGED OVER THE WINDOW AND NOT OVER A BOX: a file let go anywhere the page does not take it makes the browser open it
     in the app's place. Only files are taken; dragged text, or a link, passes as if this were not here. */
  useEffect(() => {
    const holds = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false
    const hover = (event: DragEvent) => {
      if (!holds(event)) return
      event.preventDefault()
      setOver(true)
    }
    // null only as the pointer leaves the window: every other leave is a move from one element to the next
    const leave = (event: DragEvent) => event.relatedTarget === null && setOver(false)
    const drop = (event: DragEvent) => {
      setOver(false)
      if (!holds(event)) return
      event.preventDefault()
      add([...(event.dataTransfer?.files ?? [])], owner, capMb)
    }
    window.addEventListener('dragenter', hover)
    window.addEventListener('dragover', hover)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', hover)
      window.removeEventListener('dragover', hover)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [owner, capMb])

  const mine = images ?? []
  const tiles = [...added.filter((t) => !mine.some((m) => m.id === t.id)), ...mine]
  const empty = tiles.length === 0 && images !== null
  const view = (id: string) => {
    const tile = document.getElementById(tileId(id))
    tile?.scrollIntoView({ block: 'center' })
    tile?.focus({ preventScroll: true })
  }

  return (
    <>
      <h1 id={HEADING} tabIndex={-1} className="sr-only">
        Assets
      </h1>
      <input
        ref={input}
        id={ASSET_FILES}
        type="file"
        multiple
        accept={ACCEPT}
        hidden
        onChange={(event) => {
          add([...(event.target.files ?? [])], owner, capMb)
          // so choosing the same file twice is two choices
          event.target.value = ''
        }}
      />
      <div role="log" aria-label="Uploads, as they happen" className="sr-only">
        {said.map((s) => (
          <p key={s.key}>{s.words}</p>
        ))}
      </div>
      {/* D8d's zone stands 14 in from its edges; under the tiles, room for the toast to clear the last row */}
      <div className={`flex flex-1 flex-col gap-[18px] ${empty ? 'p-[14px]' : 'p-[16px_20px_96px] tablet:p-[20px_24px_96px]'}`}>
        {/* 390 puts the action first, full width, as S3 does: the bar that holds it is not drawn there. */}
        {empty ? null : (
          <div className="tablet:hidden">
            <UploadButton look="mobile" />
          </div>
        )}
        {lines.length > 0 ? (
          <ul aria-label="Uploads" className="flex flex-col rounded border border-line bg-surface px-4 shadow-sm">
            {lines.map((line) => (
              <UploadLine key={line.key} line={line} />
            ))}
          </ul>
        ) : null}
        {images === null ? <Banner kind="error">{W.unread}</Banner> : null}
        {empty ? (
          <DropZone capMb={capMb}>
            <Button id={CHOOSE} size={38} className="shadow-sm" onClick={() => input.current?.click()}>
              {W.choose}
            </Button>
          </DropZone>
        ) : (
          <>
            <p className="text-[12.5px] text-ink-soft">{W.tradeOff}</p>
            <ul aria-label="Images" className="grid grid-cols-2 gap-[14px] tablet:grid-cols-3 min-[1200px]:grid-cols-5">
              {tiles.map((tile) => (
                <ImageTile key={tile.id} tile={tile} pictures={pictures} />
              ))}
            </ul>
          </>
        )}
      </div>
      {/* S10b: everything but the side menu. Nothing in it takes the pointer, so the window above hears the drop. */}
      {over ? (
        <div data-drop aria-hidden className="pointer-events-none fixed inset-0 z-20 flex bg-paper p-[14px] tablet:left-[220px]">
          <DropZone capMb={capMb} />
        </div>
      ) : null}
      {toast !== null ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[22px] z-10 flex justify-center px-4 tablet:left-[220px]">
          <div className="pointer-events-auto">
            <Toast
              action={W.view}
              onAction={() => {
                view(toast.tile)
                set({ toast: null })
              }}
            >
              {toast.words}
              {toast.sizes === null ? null : <span className="font-mono text-control-label"> {toast.sizes}</span>}
            </Toast>
          </div>
        </div>
      ) : null}
    </>
  )
}

const HEADING = 'assets-heading'
const CHOOSE = 'choose-files'
const tileId = (id: string) => `asset-${id}`
const lineId = (key: number) => `upload-${key}`

/** D8d's zone, and S10b's, which is the same one with no button in it */
function DropZone({ capMb, children = null }: { capMb: number; children?: ReactNode }) {
  return (
    <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-[14px] rounded-lg border-2 border-dashed border-coral bg-coral-tint/[.72] p-5 text-center">
      <Upload size={44} className="text-coral-deep" />
      <div className={`flex flex-col items-center ${children === null ? 'gap-[5px]' : 'gap-3'}`}>
        <p className="font-display text-[24px] font-bold tracking-[-0.01em] text-ink">{W.drop}</p>
        {children}
        <p className="text-ui-dense text-ink-soft-aa">{W.types(capMb)}</p>
        <p className="text-control-label text-ink-soft-aa">{W.tradeOff}</p>
      </div>
    </div>
  )
}

/** S10a's tile. The dark foot is the hovered one's; a keyboard's focus shows it too, and a touch screen, which hovers over nothing,
 *  always. Focusable so View has somewhere to land; Story 8.5 makes it open the details. `memo`, because an upload's byte count is
 *  the page's state and moves many times a second, under as many as a thousand tiles. */
const ImageTile = memo(function ImageTile({ tile, pictures }: { tile: Tile; pictures: string }) {
  const logo = tile.mime === 'image/svg+xml'
  return (
    <li
      id={tileId(tile.id)}
      tabIndex={0}
      className={`group relative aspect-[4/3] overflow-hidden rounded-thumb outline-none transition-shadow hover:shadow-sketch-menu focus:shadow-focus ${logo ? 'border border-line bg-surface' : 'bg-paper-sunk'}`}
    >
      {/* not draggable: a browser offers a dragged picture as a file, which would open the drop zone */}
      <img src={`${pictures}?image=${tile.id}&w=400`} alt="" loading="lazy" draggable={false} className={`size-full ${logo ? 'object-contain p-5' : 'object-cover'}`} />
      <div className="absolute inset-0 flex flex-col justify-end gap-[5px] bg-linear-to-t from-ink/[.74] to-ink/0 to-55% p-[10px] text-surface opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100 coarse:opacity-100">
        <span className="truncate text-control-label font-semibold">{tile.display_name}</span>
        <span className="font-mono text-[10px] text-surface/75">{bytesLabel(tile.bytes)}</span>
      </div>
    </li>
  )
})

function UploadLine({ line: { key, file, step, sent, total, words, again } }: { line: Line }) {
  const ended = step === 'failed' || step === 'said'
  const named = words.includes(file.name)
  return (
    <li id={lineId(key)} className="flex items-center gap-3 border-t border-line-soft py-3 first:border-t-0">
      <div className="min-w-0 flex-1">
        {ended ? (
          <p className="text-control-label text-ink [overflow-wrap:anywhere]">
            {named ? null : <span className="block font-medium">{file.name}</span>}
            {words}
          </p>
        ) : step === 'sending' ? (
          <Progress label={file.name} count={W.count(sent, total)} percent={total === 0 ? 0 : (sent / total) * 100} />
        ) : (
          <p className="flex justify-between gap-3">
            <span className="truncate text-control-label font-medium text-ink">{file.name}</span>
            <span className="shrink-0 text-helper-caption text-ink-soft">{step === 'waiting' ? W.waiting : W.optimizing}</span>
          </p>
        )}
      </div>
      {step === 'failed' || again ? (
        <Button size={28} aria-disabled={again || undefined} aria-busy={again || undefined} onClick={again ? undefined : () => tryAgain(key)}>
          <BusyLabel pending={again} busy={W.tryingAgain}>
            {W.tryAgain}
          </BusyLabel>
        </Button>
      ) : null}
      {ended ? (
        <IconButton
          label={W.dismiss(file.name)}
          className="coarse:size-11"
          onClick={(event) => {
            // focus goes to the line that takes its place, or to the page's heading after the last one
            const li = event.currentTarget.closest('li')
            const next = (li?.nextElementSibling ?? li?.previousElementSibling)?.querySelector('button') ?? document.getElementById(HEADING)
            next?.focus()
            dropLine(key)
          }}
        >
          <X size={14} />
        </IconButton>
      ) : null}
    </li>
  )
}
