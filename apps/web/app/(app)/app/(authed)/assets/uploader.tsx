'use client'

import { useSearchParams } from 'next/navigation'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DeleteImage } from '@/components/assets/delete-image'
import { ImageDetails } from '@/components/assets/image-details'
import { Meter, RoomCard } from '@/components/assets/room'
import { Uploads, UploadsSaid } from '@/components/assets/upload-line'
import { Banner } from '@/components/kit/banner'
import { Button } from '@/components/kit/button'
import { ring } from '@/components/kit/greyed'
import { ChevronDown, InfoCircle, Trash, Upload } from '@/components/kit/icons'
import { Menu, openPopover } from '@/components/kit/select'
import { Toast } from '@/components/kit/toast'
import { searchAssets, UploadButton } from '@/components/shell/shell'
import { ACCEPT, ASSET_FILES, ASSET_SORTS, ASSET_TYPES, ASSET_WORDS as W, bytesLabel, findImages, noneFound, pictureAt, type AssetSort, type AssetType } from '@/lib/assets'
import { arrowKeys, item, openMenu } from '@/lib/menu'
import { isFull } from '@/lib/plan'
import { CLEAR_SEARCH } from '@/lib/projects'
import { useSaid } from '@/lib/renders'
import { useRoom } from '@/lib/room'
import { add, CHOOSE, dropToast, forget, HEADING, holdsFiles, revisedOver, tileId, useUploads } from '@/lib/upload-queue'
import type { Tile } from '@/server/asset-upload'

/* ───────── STORY 8.1 — THE LIBRARY AND ITS UPLOAD: S10a with images, D8d with none, S10b while files are dragged over. STORY 8.2 —
   S10a's search, filter and sort, over the images already here: none of them asks the server for anything.

   Undrawn, so extrapolated (R-74): the progress lines, the Kit's `Progress` in a Kit card above the tiles; and 390, two tiles
   across under S3's full-width button, the pills wrapping.

   STORY 8.3 — THE SPACE. Undrawn too: at 390 the side menu's meter at the top of the page, as ☰ draws it; and D4b's card under the
   lines, while the library is full or a line says its file did not fit. A full library takes no file: Upload is greyed, nothing
   dragged over draws S10b, and a file let go says why on its line, with nothing optimized or sent.

   STORY 8.4 — S10a's chip ("Used in 2 projects") and ⋯, and S10c's delete behind it (`components/assets/delete-image.tsx`). The page is
   never read again (8.1's Review), so what a delete removes the page removes itself: `gone`, over the page's images and the queue's
   `added` (`forget`, which the picker's last read asks too), and the space the answer carried, which the meter shows at once. The
   keyboard's place goes to the next image, else the one before, else the heading. Undrawn, so extrapolated (R-74): the ⋯'s menu, S3c's.

   STORY 8.5 — S10d, an image's details (`components/assets/image-details.tsx`): the tile's picture is a button that opens it, the ⋯'s
   menu is Details then Delete, and the toast's View goes to the image and opens it. What it renames or replaces the page draws over what
   it read (`revised`, the queue's), for the page is still never read again; an image it finds deleted elsewhere goes as a delete does,
   said as one. Undrawn, so extrapolated (R-74): the menu's Details. */

export function Library({ owner, images, pictures, capMb }: { owner: string; images: readonly Tile[] | null; pictures: string; capMb: number }) {
  const { lines, added, toast, said, revised } = useUploads(owner)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const q = useSearchParams().get('q')?.trim() ?? ''
  const [type, setType] = useState<AssetType>('all')
  const [sort, setSort] = useState<AssetSort>('newest')
  const full = isFull(useRoom())

  // a toast is for who is looking: coming back to the page is not a second upload, nor is one the editor's picker sent meanwhile
  useLayoutEffect(() => {
    dropToast()
    return dropToast
  }, [])

  /* FILES, DRAGGED OVER THE WINDOW AND NOT OVER A BOX: a file let go anywhere the page does not take it makes the browser open it
     in the app's place. Only files are taken; dragged text, or a link, passes as if this were not here. */
  useEffect(() => {
    const hover = (event: DragEvent) => {
      if (!holdsFiles(event)) return
      event.preventDefault()
      setOver(true)
    }
    // null only as the pointer leaves the window: every other leave is a move from one element to the next
    const leave = (event: DragEvent) => event.relatedTarget === null && setOver(false)
    const drop = (event: DragEvent) => {
      setOver(false)
      if (!holdsFiles(event)) return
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

  // Story 8.4 — what this page deleted, gone from it at once: the page is never read again
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set())
  // Story 8.5 — and what it renamed or replaced, drawn over what was read
  const tiles = useMemo(
    () => [...added.filter((t) => !images?.some((m) => m.id === t.id)), ...(images ?? [])].filter((t) => !gone.has(t.id)).map((t) => revisedOver(t, revised)),
    [added, images, gone, revised],
  )
  // a full library offers no Choose files
  const empty = tiles.length === 0 && images !== null && !full
  // a library that could not be read is never searched: what is not found in part of one may be in the rest
  const shown = useMemo(() => (images === null ? tiles : findImages(tiles, { q, type, sort })), [images, tiles, q, type, sort])

  const [count, sayCount] = useSaid()
  const counted = useRef({ q, type })
  useEffect(() => {
    if (counted.current.q === q && counted.current.type === type) return
    counted.current = { q, type }
    if (!empty && images !== null) sayCount(shown.length === 0 ? noneFound(q, type) : W.found(shown.length))
    // how many a search or a filter found, and never how many an upload made them
  }, [q, type])

  /** The image View is on its way to: a search or a filter that hid it comes off first, and it is drawn a moment after */
  const [going, setGoing] = useState<string | null>(null)
  useEffect(() => {
    const tile = going === null ? null : document.getElementById(tileId(going))
    if (tile === null) return
    tile.scrollIntoView({ block: 'center' })
    tile.focus({ preventScroll: true })
    setGoing(null)
  })
  /** Story 8.4 — the image whose delete window is open, and the ⋯ it was opened from. ponytail (Story 8.5's Dev): not keyed by its opening
   *  as `looking` is below, so a delete window opened again within the task before the last one's late `close` would be shut by it. From
   *  the page that takes Escape, Enter on the ⋯ and Enter on Delete inside one task, which no hand does; key it as `looking` if a path ever
   *  reopens it in one press. */
  const [asking, setAsking] = useState<{ tile: Tile; back: string } | null>(null)
  const ask = useCallback((tile: Tile, back: string) => setAsking({ tile, back }), [])
  /** Story 8.5 — the image whose details are open, what they were opened from (its tile, or its ⋯), and which opening this is: a window's
   *  `close` arrives a task after it closes, so one opened again at once is a new window, and the old one's close never takes it away */
  const [looking, setLooking] = useState<{ tile: Tile; back: string; n: number } | null>(null)
  const openings = useRef(0)
  const look = useCallback((tile: Tile, back: string) => setLooking({ tile, back, n: (openings.current += 1) }), [])
  const closed = (n: number) => setLooking((was) => (was?.n === n ? null : was))
  /** …and where the keyboard's place goes once a delete has been drawn: the image that took its place, else the one before, else the heading */
  const landing = useRef<string | null>(null)
  useEffect(() => {
    if (landing.current === null) return
    const to = document.getElementById(landing.current) ?? document.getElementById(HEADING)
    landing.current = null
    to?.focus({ preventScroll: true })
  })
  // Story 8.5 — and one found deleted elsewhere (any of S10d's calls answering 404) goes the same way, said as what happened
  const deleted = (tile: Tile, words = W.deleted(tile.display_name)) => {
    const at = shown.findIndex((t) => t.id === tile.id)
    // (Story 8.5's Review) an image a rename or a replace took out of the search or the filter is not shown: the heading, never the first
    const next = at === -1 ? undefined : (shown[at + 1] ?? shown[at - 1])
    landing.current = next === undefined ? HEADING : tileId(next.id)
    setGone((was) => new Set([...was, tile.id]))
    forget(tile.id)
    setAsking(null)
    setLooking(null)
    sayCount(words)
  }

  const view = (id: string) => {
    if (!shown.some((t) => t.id === id)) {
      setType('all')
      searchAssets('')
    }
    setGoing(id)
    dropToast()
    // Story 8.5 — and its details open over it, given back to it on close
    const tile = tiles.find((t) => t.id === id)
    if (tile !== undefined) look(tile, tileId(id))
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
      <UploadsSaid said={said} />
      <p id="assets-count" aria-live="polite" className="sr-only">
        <span key={count.n}>{count.words}</span>
      </p>
      {/* D8d's zone stands 14 in from its edges; under the tiles, room for the toast to clear the last row */}
      <div className={`flex flex-1 flex-col gap-[18px] ${empty ? 'p-[14px]' : 'p-[16px_20px_96px] tablet:p-[20px_24px_96px]'}`}>
        {/* 390: the meter, as ☰ draws it, and the action, full width, as S3 does: the bar that holds it is not drawn there. */}
        <div className="tablet:hidden">
          <Meter at="page" />
        </div>
        {empty ? null : (
          <div className="tablet:hidden">
            <UploadButton look="mobile" />
          </div>
        )}
        {empty || images === null ? null : <Finder type={type} onType={setType} sort={sort} onSort={setSort} all={tiles.length} />}
        <Uploads lines={lines} />
        <RoomCard lines={lines} />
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
            {shown.length === 0 && images !== null ? (
              <p className="text-ui-dense text-ink-soft [overflow-wrap:anywhere]">
                {noneFound(q, type)}{' '}
                {q === '' ? null : (
                  <button
                    type="button"
                    onClick={() => {
                      // the button goes with the search it ends, so the keyboard's place goes to the page's heading
                      document.getElementById(HEADING)?.focus()
                      searchAssets('')
                    }}
                    className={`font-medium text-coral-text underline ${ring}`}
                  >
                    {CLEAR_SEARCH}
                  </button>
                )}
              </p>
            ) : (
              <ul aria-label="Images" className="grid grid-cols-2 gap-[14px] tablet:grid-cols-3 min-[1200px]:grid-cols-5">
                {shown.map((tile) => (
                  <ImageTile key={tile.id} tile={tile} pictures={pictures} onDetails={look} onDelete={ask} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      {/* S10b: everything but the side menu. Nothing in it takes the pointer, so the window above hears the drop. */}
      {over && !full ? (
        <div data-drop aria-hidden className="pointer-events-none fixed inset-0 z-20 flex bg-paper p-[14px] tablet:left-[220px]">
          <DropZone capMb={capMb} />
        </div>
      ) : null}
      {asking === null ? null : <DeleteImage key={asking.tile.id} owner={owner} tile={asking.tile} back={asking.back} onDeleted={deleted} onClose={() => setAsking(null)} />}
      {looking === null ? null : (
        <ImageDetails
          key={looking.n}
          owner={owner}
          tile={looking.tile}
          pictures={pictures}
          capMb={capMb}
          back={looking.back}
          onClose={() => closed(looking.n)}
          onDeleted={(tile) => deleted(tile)}
          onGone={(tile) => deleted(tile, W.gone(tile.display_name))}
        />
      )}
      {toast !== null ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[22px] z-10 flex justify-center px-4 tablet:left-[220px]">
          <div className="pointer-events-auto">
            <Toast action={W.view} onAction={() => view(toast.tile)}>
              {toast.words}
              {toast.sizes === null ? null : <span className="font-mono text-control-label"> {toast.sizes}</span>}
            </Toast>
          </div>
        </div>
      ) : null}
    </>
  )
}

/** S10a's row: the pills, and the sort at the right */
function Finder({ type, onType, sort, onSort, all }: { type: AssetType; onType: (type: AssetType) => void; sort: AssetSort; onSort: (sort: AssetSort) => void; all: number }) {
  return (
    <div className="flex items-center gap-2">
      <div role="group" aria-label={W.filter} className="flex flex-wrap gap-2">
        {ASSET_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === type}
            onClick={() => onType(t)}
            className={`rounded-pill border px-[14px] py-1 text-[12.5px] transition-colors coarse:min-h-11 ${ring} ${t === type ? 'border-ink bg-ink font-semibold text-paper' : 'border-line bg-surface font-medium text-ink-soft hover:text-ink'}`}
          >
            {W.type(t, all)}
          </button>
        ))}
      </div>
      <button
        type="button"
        id="assets-sort"
        aria-label={`${W.sort}: ${W.sorts[sort]}`}
        popoverTarget="assets-sort-menu"
        onClick={(event) => {
          const menu = document.getElementById('assets-sort-menu')
          if (menu) openPopover(menu, event.currentTarget, { side: 'down', align: 'right' }, menu.querySelector<HTMLElement>('[aria-current="true"]'))
        }}
        className={`ml-auto flex h-8 shrink-0 items-center gap-[6px] rounded-sm border border-line bg-surface px-[11px] text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong coarse:h-11 ${ring}`}
      >
        {W.sorts[sort]}
        <ChevronDown size={11} className="text-ink-soft" />
      </button>
      <div id="assets-sort-menu" popover="auto" onKeyDown={arrowKeys} className="overflow-visible border-0 bg-transparent p-0">
        <Menu label={W.sort} width="w-[160px]" items={ASSET_SORTS.map((s) => ({ label: W.sorts[s], active: s === sort, onSelect: () => onSort(s) }))} />
      </div>
    </div>
  )
}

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

/** S10a's tile. The dark foot is the hovered one's; a keyboard's focus shows it too — on the picture, or on its ⋯ — and a touch screen,
 *  which hovers over nothing, always. `memo`, because an upload's byte count is the page's state and moves many times a second, under as
 *  many as a thousand tiles. Story 8.4 — the name and its ⋯ on the first line, the size and the chip on the second. STORY 8.5 — the
 *  picture is a button that opens S10d (and where View lands); the ⋯ sits beside it and never inside it (`nested-interactive`), the foot
 *  over it letting the pointer through to it; the menu is Details, then Delete. */
const ImageTile = memo(function ImageTile({ tile, pictures, onDetails, onDelete }: { tile: Tile; pictures: string; onDetails: (tile: Tile, back: string) => void; onDelete: (tile: Tile, back: string) => void }) {
  const logo = tile.mime === 'image/svg+xml'
  const menuId = `asset-menu-${tile.id}`
  const more = `asset-more-${tile.id}`
  const choose = (act: (tile: Tile, back: string) => void) => () => {
    document.getElementById(menuId)?.hidePopover()
    act(tile, more)
  }
  return (
    <li className={`group relative aspect-[4/3] overflow-hidden rounded-thumb transition-shadow hover:shadow-sketch-menu has-[>button:focus]:shadow-focus ${logo ? 'border border-line bg-surface' : 'bg-paper-sunk'}`}>
      <button type="button" id={tileId(tile.id)} aria-label={W.details(tile.display_name)} onClick={() => onDetails(tile, tileId(tile.id))} className="block size-full outline-none">
        {/* not draggable: a browser offers a dragged picture as a file, which would open the drop zone. Story 8.5 — its address carries
            the hash, so a replaced file is fetched anew */}
        <img src={pictureAt(pictures, tile, 400)} alt="" loading="lazy" draggable={false} className={`size-full ${logo ? 'object-contain p-5' : 'object-cover'}`} />
      </button>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end gap-[5px] bg-linear-to-t from-ink/[.74] to-ink/0 to-55% p-[10px] text-surface opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 coarse:opacity-100">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="truncate text-control-label font-semibold">{tile.display_name}</span>
          <button
            type="button"
            id={more}
            popoverTarget={menuId}
            aria-label={W.options(tile.display_name)}
            onClick={(event) => {
              const menu = document.getElementById(menuId)
              if (menu) openMenu(menu, event.currentTarget, { side: 'down', align: 'right' })
            }}
            className={`pointer-events-auto shrink-0 rounded-sm px-1 font-semibold tracking-[2px] text-surface coarse:min-h-11 coarse:min-w-11 ${ring}`}
          >
            ⋯
          </button>
        </div>
        <div className="flex items-center gap-[7px]">
          <span className="whitespace-nowrap font-mono text-[10px] text-surface/75">{bytesLabel(tile.bytes)}</span>
          {tile.used ? <span className="ml-auto whitespace-nowrap rounded-pill border border-surface/30 bg-surface/[.18] px-[7px] py-px text-[10px] font-medium text-surface">{W.used(tile.used)}</span> : null}
        </div>
      </div>
      {/* S3c's menu, as the project card's ⋯ opens it: light dismiss, Escape and focus back on the ⋯ are the platform's */}
      <div id={menuId} popover="auto" onKeyDown={arrowKeys} className="w-[160px] flex-col rounded border border-line bg-surface p-[6px] shadow-lg open:flex">
        <button type="button" onClick={choose(onDetails)} className={`${item} ${ring} text-ink hover:bg-paper`}>
          <span className="shrink-0 text-ink-soft">
            <InfoCircle size={15} />
          </span>
          {W.detailsItem}
        </button>
        <button type="button" onClick={choose(onDelete)} className={`${item} ${ring} text-danger-text hover:bg-danger-tint`}>
          <span className="shrink-0 text-danger">
            <Trash size={15} />
          </span>
          {W.delete}
        </button>
      </div>
    </li>
  )
})
