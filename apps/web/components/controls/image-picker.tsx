'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { RoomCard } from '@/components/assets/room'
import { Uploads, UploadsSaid } from '@/components/assets/upload-line'
import { Banner } from '@/components/kit/banner'
import { ring, slimScrollbar } from '@/components/kit/greyed'
import { AssetRow, DropZone } from '@/components/kit/image-control'
import { SearchInput } from '@/components/kit/input'
import { openPopover } from '@/components/kit/select'
import { ACCEPT, ASSET_WORDS as W, findImages, imageMeta, noneFound, pictureAt } from '@/lib/assets'
import { isFull } from '@/lib/plan'
import { CLEAR_SEARCH } from '@/lib/projects'
import { useRoom } from '@/lib/room'
import { add, Answered, DROP, HEADING, holdsFiles, isForgotten, listImages, revisedOver, tileId, useUploads } from '@/lib/upload-queue'
import type { LibraryImage } from '@/server/asset-list'
import type { Tile } from '@/server/asset-upload'
import { gridKeys } from './icon-picker'

/* The Image Picker (Appendix C, Story 4.5): the Kit's asset row (`Editor Sidebar Kit.dc.html:256`), and since Story 8.2 the
   CUSTOMER'S OWN IMAGES behind it. An image prop stores an ASSET ID and the render resolves it (AD-27(b)), so what this hands back
   is an id, never a URL; null empties the slot. A sample picture never reaches a customer's site, so none is offered: one a design
   comes with is drawn, and the row says what it is.

   The picker is EXTRAPOLATED from P0-2's (`P0-2 Icon Slot and Picker.dc.html:56`, R-74), since no frame draws it: its popover, its
   search, its grid the arrows walk, its no-match line, and Remove at its foot. The Kit's drop zone stands under the images, and
   uploads through the Assets page's own queue (`lib/upload-queue.ts`). It is drawn, and the library read, only while it is open.
   STORY 8.3 — a full library keeps its images and loses the drop box: D4b's card stands there instead, as it stands under the lines
   while one says its file did not fit. */

export type ImageSource = {
  /** whose library */
  owner: string
  capMb: number
  /** the canvas route, which draws any image by its id: the customer's, or a sample */
  pictures: string
  samples: readonly { id: string; bytes: number }[]
  /** the customer's images the page itself has read, for a row's name and size */
  known: readonly Tile[]
  /** told of an image about to be chosen, so whatever draws the slot can draw it at once */
  learn?: (image: LibraryImage) => void
}

/** The library as it was last read, shown while it is read again. ponytail: the last account's alone, for as long as the tab lives. */
let held: { owner: string; images: readonly LibraryImage[] } | null = null
/** …the owner's, less what this tab has deleted since (Story 8.4, `forget`), and as this tab has renamed or replaced them (Story 8.5) */
const heldBy = (owner: string, revised: ReadonlyMap<string, Tile>) => (held?.owner === owner ? held.images.filter((i) => !isForgotten(i.id)).map((i) => revisedOver(i, revised)) : null)
const COLUMNS = 4
/** Story 8.5 — with its hash, so a replaced file is fetched anew; a sample has none */
const pictureOf = ({ pictures }: ImageSource, image: { id: string; hash?: string }) => pictureAt(pictures, image, 400)

export function ImagePicker({
  id,
  label,
  value,
  source,
  onChange,
  aside = null,
}: {
  id: string
  label: string
  value: unknown
  source: ImageSource
  onChange: (id: string | null) => void
  /** Story 7.10 — the label row's slot the Kit's other controls have: the promote action or the "In Ghost" tag */
  aside?: ReactNode
}) {
  // which opening this is, and 0 while it is closed: a picker opened again before the browser has said it closed is another opening
  const [open, setOpen] = useState(0)
  const openings = useRef(0)
  const { added, revised } = useUploads(source.owner)
  // Story 8.5 — what this tab renamed or replaced comes first: the slot's row says the new name, and draws the new file
  const found = [...source.known, ...added, ...(heldBy(source.owner, revised) ?? [])].find((i) => i.id === value)
  const mine = found === undefined ? (typeof value === 'string' ? revised.get(value) : undefined) : revisedOver(found, revised)
  const sample = source.samples.find((a) => a.id === value)
  const shown = mine ?? sample
  const pop = `${id}-images`
  const action = shown ? W.replace : W.chooseOne
  return (
    <div className="flex flex-col gap-[5px]">
      <span className="flex items-center gap-[6px] text-control-label font-medium text-ink-soft">
        <span id={`${id}-label`}>{label}</span>
        {aside}
      </span>
      <AssetRow
        name={mine?.display_name ?? (sample ? W.sample : W.noImage)}
        meta={shown ? imageMeta({ mime: 'image/svg+xml', ...shown }) : '—'}
        src={shown && pictureOf(source, shown)}
        action={action}
        replace={{
          id,
          'aria-label': `${action} ${label}`,
          popoverTarget: pop,
          onClick: (event) => {
            const el = document.getElementById(pop)
            if (!el || el.matches(':popover-open')) return
            setOpen((openings.current += 1))
            openPopover(el, event.currentTarget, { side: 'down', align: 'right' })
          },
        }}
      />
      <div
        id={pop}
        popover="auto"
        role="dialog"
        aria-label={W.images}
        onToggle={(event) => event.newState === 'closed' && setOpen(0)}
        className="w-[380px] max-w-[calc(100vw-16px)] rounded border border-line bg-surface p-0 shadow-lg"
      >
        {/* Story 8.4 — filled is the slot holding a value, drawn or not: a deleted image's slot offers Remove image too */}
        {open > 0 ? <Images key={open} id={id} value={value} filled={typeof value === 'string' && value !== ''} source={source} close={() => hide(pop)} onChange={onChange} /> : null}
      </div>
    </div>
  )
}

const hide = (pop: string) => {
  const el = document.getElementById(pop)
  if (el?.matches(':popover-open')) el.hidePopover()
}

/** The picker, from one opening to its closing */
function Images({ id, value, filled, source, close, onChange }: { id: string; value: unknown; filled: boolean; source: ImageSource; close: () => void; onChange: (id: string | null) => void }) {
  const { owner, capMb } = source
  const { lines, added, landed, said, revised } = useUploads(owner)
  const [read, setRead] = useState<'reading' | 'read' | 'failed' | 'signed out'>('reading')
  const [query, setQuery] = useState('')
  const files = useRef<HTMLInputElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const full = isFull(useRoom())

  useEffect(() => {
    let alive = true
    listImages(owner).then(
      (images) => {
        // an opening's own answer and no other's: an earlier one's, late, is older than what is held
        if (!alive) return
        held = { owner, images }
        setRead('read')
        // the slot's own image, where the page could not read it: told of now, so it is drawn and named
        const own = source.known.some((i) => i.id === value) ? undefined : images.find((i) => i.id === value)
        if (own) source.learn?.(own)
      },
      (error) => alive && setRead(error instanceof Answered && error.status === 401 ? 'signed out' : 'failed'),
    )
    return () => {
      alive = false
    }
  }, [owner])

  const choose = (image: Tile | LibraryImage) => {
    // an upload's answer names no sizes: one the library had already is told of as it was read, and a new one is drawn at its own
    // until the editor is next opened
    const whole = [image, ...(list ?? []), ...source.known].find((i): i is LibraryImage => i.id === image.id && 'renditions' in i)
    source.learn?.(whole ?? { ...image, w: null, renditions: ['original'] })
    if (image.id !== value) onChange(image.id)
  }

  /* ONE FILE IS CHOSEN WHEN IT LANDS, by the picker it was given to, and only while that is still open: this is gone with it. Through
     the `onChange` of this very render, because the one the upload began under was built from the section as it stood then, and
     would undo what has been edited since. A file with something left to say leaves the picker open, so it can be read. */
  const wanted = useRef<number | null>(null)
  const take = (dropped: readonly File[]) => {
    const [key] = add(dropped, owner, capMb)
    // a file refused on the spot is no choice, and takes nothing from one on its way
    if (key !== undefined) wanted.current = dropped.length === 1 ? key : null
  }
  useEffect(() => {
    if (landed === null || landed.key !== wanted.current) return
    wanted.current = null
    choose(landed.tile)
    if (!lines.some((l) => l.key === landed.key)) close()
  }, [landed])

  const list = heldBy(owner, revised)
  const all: (Tile | LibraryImage)[] = [...added.filter((t) => !list?.some((i) => i.id === t.id)), ...(list ?? [])]
  const found = findImages(all, { q: query })
  return (
    <div
      className="flex flex-col gap-[10px] p-3"
      onDragOver={(event) => holdsFiles(event.nativeEvent) && event.preventDefault()}
      onDrop={(event) => {
        if (!holdsFiles(event.nativeEvent)) return
        event.preventDefault()
        take([...event.dataTransfer.files])
      }}
    >
      <span id={HEADING} tabIndex={-1} className="text-ui-dense font-semibold text-ink outline-none">
        {W.images}
      </span>
      <SearchInput
        id={`${id}-q`}
        label={W.search}
        labelHidden
        placeholder={W.search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown') return
          event.preventDefault()
          grid.current?.querySelector<HTMLElement>('[data-cell]')?.focus()
        }}
      />
      <p aria-live="polite" className="sr-only">
        {query.trim() === '' || list === null ? '' : W.found(found.length)}
      </p>
      <UploadsSaid said={said} />
      {/* the 4px let a focused image's ring out of the box that scrolls it */}
      <div className={`-m-1 flex max-h-[300px] flex-col gap-[10px] overflow-y-auto p-1 ${slimScrollbar}`}>
        {read === 'failed' || read === 'signed out' ? <Banner kind="error">{read === 'failed' ? W.unread : W.unseen}</Banner> : null}
        <Uploads lines={lines} />
        {full ? null : <RoomCard lines={lines} />}
        {list === null && read === 'reading' ? (
          <>
            <p className="sr-only">{W.loading}</p>
            <div aria-hidden data-outline className="grid grid-cols-4 gap-[6px]">
              {Array.from({ length: COLUMNS * 2 }, (_, n) => (
                <div key={n} className="aspect-[4/3] rounded-[6px] bg-paper-sunk" />
              ))}
            </div>
          </>
        ) : found.length > 0 ? (
          <div ref={grid} role="group" aria-label={W.images} onKeyDown={(event) => gridKeys(event, { right: 1, down: COLUMNS })} className="grid grid-cols-4 gap-[6px]">
            {found.map((image, i) => (
              <button
                key={image.id}
                id={tileId(image.id)}
                type="button"
                data-cell=""
                tabIndex={i === 0 ? 0 : -1}
                title={image.display_name}
                aria-label={image.display_name}
                aria-pressed={image.id === value}
                onClick={() => {
                  close()
                  choose(image)
                }}
                className={`aspect-[4/3] overflow-hidden rounded-[6px] border ${image.id === value ? 'border-coral shadow-[0_0_0_2px_var(--color-coral-wash)]' : 'border-line hover:border-line-strong'} ${ring}`}
              >
                <img src={pictureOf(source, image)} alt="" loading="lazy" draggable={false} className={`size-full ${image.mime === 'image/svg+xml' ? 'object-contain p-2' : 'object-cover'}`} />
              </button>
            ))}
          </div>
        ) : all.length > 0 && list !== null ? (
          <p className="text-[11.5px] leading-[1.5] text-ink-soft [overflow-wrap:anywhere]">
            {noneFound(query, 'all')}{' '}
            <button
              type="button"
              onClick={() => {
                setQuery('')
                document.getElementById(`${id}-q`)?.focus()
              }}
              className={`font-medium text-coral-text underline ${ring}`}
            >
              {CLEAR_SEARCH}
            </button>
          </p>
        ) : read === 'read' ? (
          <p className="text-[11.5px] leading-[1.5] text-ink-soft">{W.none}</p>
        ) : null}
      </div>
      <input
        ref={files}
        type="file"
        multiple
        accept={ACCEPT}
        hidden
        onChange={(event) => {
          take([...(event.target.files ?? [])])
          // so choosing the same file twice is two choices
          event.target.value = ''
        }}
      />
      {full ? (
        <RoomCard lines={lines} />
      ) : (
        <div className="flex flex-col gap-[6px]">
          <DropZone id={DROP} formats={W.types(capMb)} onClick={() => files.current?.click()} />
          <p className="text-center text-helper-caption text-ink-soft">{W.tradeOff}</p>
        </div>
      )}
      {filled ? (
        <div className="flex justify-end border-t border-line px-[2px] pt-2">
          <button
            type="button"
            onClick={() => {
              close()
              onChange(null)
            }}
            className={`text-[12px] font-medium text-coral-text ${ring}`}
          >
            {W.remove}
          </button>
        </div>
      ) : null}
    </div>
  )
}
