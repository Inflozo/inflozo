'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { DeleteImage } from '@/components/assets/delete-image'
import { Button, buttonClasses } from '@/components/kit/button'
import { closeOnBackdrop, detailsSheet } from '@/components/kit/dialog'
import { ring } from '@/components/kit/greyed'
import { ChevronRight, Copy, Download, Pencil, Refresh, Trash, X } from '@/components/kit/icons'
import { BusyLabel } from '@/components/kit/submit'
import { ACCEPT, ASSET_WORDS as W, bytesLabel, dayLabel, pictureAt, SHARE_LINK_DAYS, shrunkFrom, sourceLabel } from '@/lib/assets'
import { initialOf } from '@/lib/data-group'
import { canvasPath } from '@/lib/editor'
import { localUses } from '@/lib/local-store'
import { followSigned, followsHere, SIGNED_WORDS } from '@/lib/signed-download'
import { Answered, downloadOf, HEADING, linkOf, listImages, renameImage, replaceImage, revise, usageOf } from '@/lib/upload-queue'
import type { LibraryImage } from '@/server/asset-list'
import type { Tile } from '@/server/asset-upload'
import type { Using } from '@/server/asset-usage'

/* ───────── STORY 8.5 — S10d, AN IMAGE'S DETAILS (`S10 Assets.dc.html`): the picture on the sunk paper, and beside it the name with its pencil
   and ×, the four facts, the projects that use it, and Copy URL, Download, Replace file (R-330) and Delete. It opens from the tile, from the
   ⋯'s Details and from the upload toast's View.

   IT READS THE IMAGE AGAIN ON OPEN (`listImages(owner, [id])`), so a change made in another tab shows, and is drawn from the tile in hand
   meanwhile; a read that fails leaves it drawn from the tile, saying so, and every action still works. Where it is used is 8.4's check:
   the index and this browser's own copies (`usageOf`, `localUses`). An image another tab deleted answers any of this with a 404, and the
   window closes with the page saying so (`onGone`).

   Undrawn, so extrapolated (R-74): the rename field, Replace's busy state and its line, Copy URL's line and its field, the window while it
   reads, an image used nowhere, and 834 and 390, where the picture sits above the details at full width and the window scrolls inside.
   "· by Maya" is left out: an account is one person. Every control that starts work says so — busy and `aria-disabled`, never
   `disabled` (R-98) — and a replace on its way is waited for by Escape, × and the backdrop alike, so the window says how it ended. */

type Check = { kind: 'checking' } | { kind: 'checked'; projects: Using[] } | { kind: 'unchecked'; words: string }
type Busy = 'copy' | 'download' | 'replace' | null
/** The image as the window knows it: the tile in hand, and S10d's facts once it is read */
type Shown = Tile & Partial<LibraryImage>

export function ImageDetails({ owner, tile, pictures, capMb, back, onClose, onDeleted, onGone }: {
  owner: string
  tile: Tile
  /** the canvas route, which draws any image by its id */
  pictures: string
  capMb: number
  /** what had the keyboard's place before, given it back on close: the tile, its ⋯, or the tile View went to */
  back: string
  onClose: () => void
  onDeleted: (tile: Tile) => void
  onGone: (tile: Tile) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const files = useRef<HTMLInputElement>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const [image, setImage] = useState<Shown>(tile)
  const [read, setRead] = useState<'reading' | 'read' | 'failed'>('reading')
  const [check, setCheck] = useState<Check>({ kind: 'checking' })
  // the rename: the name being typed, or null; and whether it is on its way. Each in a ref too, which the field's blur reads: a blur can
  // arrive after Escape took the rename back, or while it saves, and must send nothing then
  const [naming, setNamingState] = useState<string | null>(null)
  const [saving, setSavingState] = useState(false)
  const typed = useRef<string | null>(null)
  const sending = useRef(false)
  const setNaming = (name: string | null) => {
    typed.current = name
    setNamingState(name)
  }
  const setSaving = (on: boolean) => {
    sending.current = on
    setSavingState(on)
  }
  const [named, setNamed] = useState('')
  const [busy, setBusy] = useState<Busy>(null)
  const [said, setSaid] = useState('')
  const [progress, setProgress] = useState<string | null>(null)
  const [copyHere, setCopyHere] = useState<string | null>(null)
  // 8.4's window over this one, by its opening: its `close` arrives a task later, so one opened again at once is a new window, and the
  // old one's close never takes it away
  const [deleting, setDeleting] = useState(0)
  const deletes = useRef(0)
  const id = `details-${tile.id}`
  const now = useRef(image)
  now.current = image

  const gone = () => onGone(now.current)

  useEffect(() => {
    dialog.current?.showModal()
    let alive = true
    listImages(owner, [tile.id]).then(
      ([found]) => {
        if (!alive) return
        if (found === undefined) return gone()
        setImage((was) => ({ ...was, ...found }))
        // (Story 8.5's Review) changed in another tab since the page was drawn: the tile and the picker are told too, as one name for one thing
        if (found.hash !== tile.hash || found.display_name !== tile.display_name) revise(owner, found)
        setRead('read')
      },
      () => alive && setRead('failed'),
    )
    localUses(owner, tile.id)
      .then(async (local) => {
        const projects = await usageOf(owner, tile.id, local.map((l) => l.projectId))
        // what this browser's own copy names, added to what the stored docs name (8.4's window, the same rule)
        return projects.map((p) => ({ ...p, sections: [...new Set([...p.sections, ...(local.find((l) => l.projectId === p.id)?.sections ?? [])])] }))
      })
      .then(
        (projects) => alive && setCheck({ kind: 'checked', projects }),
        // any failure, signed out included, is the one sentence the spec gives the list (S10c's 401 sentence is about deleting)
        () => alive && setCheck({ kind: 'unchecked', words: W.usageUnread }),
      )
    return () => {
      alive = false
    }
  }, [owner, tile.id])

  useEffect(() => {
    if (naming === null) return
    nameField.current?.focus()
  }, [naming === null])
  useEffect(() => {
    if (copyHere === null) return
    document.getElementById(`${id}-url`)?.focus()
    ;(document.getElementById(`${id}-url`) as HTMLInputElement | null)?.select()
  }, [copyHere])

  /* ─── RENAME: Enter or leaving the field saves; Escape puts it back. An empty name, or the same one, sends nothing. The keyboard's place
     goes back to the name once it is drawn again — unless it has left the field for somewhere else (a Tab that saved) */
  const refocus = useRef(false)
  const stopNaming = () => {
    refocus.current = true
    setNaming(null)
  }
  useEffect(() => {
    if (naming !== null || !refocus.current) return
    refocus.current = false
    const at = document.activeElement
    if (at === null || at === document.body || at === dialog.current) document.getElementById(`${id}-name`)?.focus({ preventScroll: true })
  }, [naming])
  const save = async () => {
    if (typed.current === null || sending.current) return
    const name = typed.current.trim()
    if (name === '' || name === image.display_name) return stopNaming()
    setSaving(true)
    setNamed('')
    try {
      const renamed = await renameImage(owner, image.id, name)
      setImage((was) => ({ ...was, ...renamed }))
      setNamed(W.renamed(renamed.display_name))
      stopNaming()
    } catch (error) {
      if (error instanceof Answered && error.status === 404) return gone()
      setNamed(error instanceof Answered && error.status === 401 ? W.signedOutRename : W.notRenamed)
    } finally {
      setSaving(false)
    }
  }

  /* ─── COPY URL (R-329): a link anyone may open for SHARE_LINK_DAYS. A clipboard the browser refuses leaves the URL selected in a
     field to copy by hand, and says nothing false (`placeholder-menu.tsx`'s rule): no "Copied" that was not. */
  const copy = async () => {
    if (busy !== null || saving) return
    setBusy('copy')
    setSaid('')
    setCopyHere(null)
    try {
      const url = await linkOf(owner, image.id)
      try {
        if (!navigator.clipboard) throw new Error('no clipboard')
        await navigator.clipboard.writeText(url)
        setSaid(W.copied(SHARE_LINK_DAYS))
      } catch {
        setCopyHere(url)
        setSaid(W.copyHere)
      }
    } catch (error) {
      if (error instanceof Answered && error.status === 404) return gone()
      setSaid(error instanceof Answered && error.status === 401 ? W.signedOutCopy : W.notCopied)
    } finally {
      setBusy(null)
    }
  }

  /* ─── DOWNLOAD: 7.23b's follow, the file an attachment so the page stays (`lib/signed-download.ts`); a 404 is the image gone */
  const href = downloadOf(owner, image.id)
  const download = async () => {
    if (busy !== null || saving) return
    setBusy('download')
    setSaid('')
    const words = await followSigned(href)
    setBusy(null)
    if (words === SIGNED_WORDS.gone) return gone()
    if (words !== null) setSaid(words)
  }

  /* ─── REPLACE FILE: the upload's own path, naming this image (`replaceImage`), its steps under the buttons */
  const replace = async (file: File) => {
    if (busy !== null) return
    setBusy('replace')
    setSaid('')
    setCopyHere(null)
    setProgress(W.optimizing)
    const ended = await replaceImage(owner, image, file, capMb, (step) => setProgress(step.step === 'optimizing' ? W.optimizing : W.count(step.sent, step.total)))
    setProgress(null)
    setBusy(null)
    if (ended.gone) return gone()
    setSaid(ended.words)
    if (ended.tile === null) return
    setImage((was) => ({ ...was, ...ended.tile }))
    // and its new facts — size, dimensions, source, "replaced" — read again, and the picker's copy made whole
    listImages(owner, [image.id]).then(
      ([found]) => {
        if (found === undefined) return
        setImage((was) => ({ ...was, ...found }))
        revise(owner, found)
      },
      // (Story 8.5's Review) and where they cannot be read, the old file's facts are not drawn beside the new file: they go, and it says so
      () => {
        setImage(({ id, display_name, bytes, mime, hash }) => ({ id, display_name, bytes, mime, hash }))
        setRead('failed')
      },
    )
  }

  const working = busy !== null || saving
  const close = () => busy === 'replace' || dialog.current?.close()
  const struck = image.source_bytes == null ? null : shrunkFrom(image.source_bytes, image.bytes)
  const from = image.source_mime != null && image.source_mime !== image.mime ? sourceLabel(image.source_mime) : null
  const logo = image.mime === 'image/svg+xml'
  const fact = 'flex items-baseline gap-[10px] border-b border-line-soft py-[7px]'
  const label = 'w-[86px] shrink-0 text-[12px] text-ink-soft'
  const outline = <span aria-hidden className="inline-block h-[10px] w-[72px] rounded-[4px] bg-paper-sunk" />
  return (
    <>
      <dialog
        ref={dialog}
        onClick={(event) => busy === 'replace' || closeOnBackdrop(event)}
        onCancel={(event) => {
          // Escape inside the rename field takes back the rename alone; a replace on its way is waited for
          if (naming !== null || busy === 'replace') event.preventDefault()
          if (naming !== null && !saving) stopNaming()
        }}
        onClose={() => {
          // (Story 8.5's Review) a second Escape is not refused: a close watcher lets a page refuse one cancel per user activation, and
          // Escape is none. A replace on its way opens the window again, so it still says how the replace ended
          if (busy === 'replace') return dialog.current?.showModal()
          // the browser gives the keyboard's place back to what had it as the window opened, at once; where it could not (a menu's row,
          // the toast's View, gone since), it goes to `back` — or, where a rename or a replace has taken that tile out of a search or a
          // filter, to the heading. Never taken from where it has moved since: this event arrives a task later
          const at = document.activeElement
          if (at === null || at === document.body || dialog.current?.contains(at)) (document.getElementById(back) ?? document.getElementById(HEADING))?.focus()
          onClose()
        }}
        aria-label={W.details(image.display_name)}
        className={detailsSheet}
      >
        <div className="flex shrink-0 items-center justify-center bg-canvas-ground p-[22px] min-[860px]:flex-[1.15]">
          <img
            key={image.hash}
            src={pictureAt(pictures, image, 800)}
            alt=""
            draggable={false}
            className={`aspect-[4/3] w-full rounded-thumb shadow-sketch-menu ${logo ? 'bg-surface object-contain p-6' : 'object-cover'}`}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[14px] p-[22px_24px] min-[860px]:overflow-y-auto">
          <div className="flex items-start justify-between gap-[10px]">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {naming === null ? (
                <button
                  type="button"
                  id={`${id}-name`}
                  aria-label={W.rename(image.display_name)}
                  // (Story 8.5's Review) not while the others are at work: a rename answered after a replace would draw the old file back
                  aria-disabled={working || undefined}
                  onClick={() => working || setNaming(image.display_name)}
                  className={`flex min-w-0 max-w-full cursor-text items-center gap-[6px] self-start rounded-sm text-left ${ring}`}
                >
                  <span className="truncate border-b border-dashed border-line-strong text-[15px] font-semibold text-ink">{image.display_name}</span>
                  <Pencil size={12} className="shrink-0 text-ink-soft" />
                </button>
              ) : (
                <input
                  ref={nameField}
                  id={`${id}-field`}
                  value={naming}
                  maxLength={255}
                  aria-label={W.rename(image.display_name)}
                  aria-busy={saving || undefined}
                  aria-disabled={saving || undefined}
                  aria-describedby={`${id}-named`}
                  readOnly={saving}
                  onChange={(event) => setNaming(event.target.value)}
                  onFocus={(event) => event.target.select()}
                  onBlur={() => void save()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void save()
                    }
                    if (event.key === 'Escape' && !saving) {
                      event.preventDefault()
                      stopNaming()
                    }
                  }}
                  className="h-[26px] w-full min-w-0 rounded-sm border border-line-strong bg-surface px-[6px] text-[15px] font-semibold text-ink outline-none focus-visible:shadow-focus"
                />
              )}
              <span id={`${id}-named`} role="status" className="text-[11.5px] font-normal leading-[1.5] text-ink-soft empty:absolute">
                {saving ? W.saving : named}
              </span>
            </div>
            <button type="button" aria-label={W.close} onClick={close} aria-disabled={busy === 'replace' || undefined} className={`-m-1 -mt-0.5 shrink-0 rounded-sm p-1 text-ink-soft hover:text-ink coarse:min-h-11 coarse:min-w-11 ${ring}`}>
              <X size={16} />
            </button>
          </div>

          <dl className="flex flex-col">
            <div className={fact}>
              <dt className={label}>{W.format}</dt>
              <dd className="flex flex-wrap items-center gap-[7px]">
                <span className="font-mono text-[11.5px] text-ink">{sourceLabel(image.mime)}</span>
                {from === null ? null : <span className="rounded-pill bg-mint-tint px-[7px] py-px text-[11px] font-medium text-mint-text">{W.optimizedFrom(from)}</span>}
              </dd>
            </div>
            <div className={fact}>
              <dt className={label}>{W.size}</dt>
              <dd className="flex flex-wrap items-center gap-[7px]">
                <span className="font-mono text-[11.5px] text-ink">{bytesLabel(image.bytes)}</span>
                {struck === null ? null : (
                  <s className="text-[11px] text-ink-soft">
                    <span className="sr-only">{W.was} </span>
                    {struck}
                  </s>
                )}
              </dd>
            </div>
            {/* an SVG has its dimensions only where it said them; while it is read, the shape that is coming */}
            {read === 'reading' || (image.w != null && image.h != null) ? (
              <div className={fact}>
                <dt className={label}>{W.dimensions}</dt>
                <dd className="font-mono text-[11.5px] text-ink">{image.w != null && image.h != null ? `${image.w} × ${image.h}` : outline}</dd>
              </div>
            ) : null}
            {read === 'reading' || image.created_at !== undefined ? (
              <div className={fact}>
                <dt className={label}>{W.uploaded}</dt>
                <dd className="text-[12.5px] text-ink">
                  {image.created_at === undefined ? outline : `${dayLabel(image.created_at)}${image.replaced_at ? ` · ${W.replacedOn(dayLabel(image.replaced_at))}` : ''}`}
                </dd>
              </div>
            ) : null}
          </dl>
          <p id={`${id}-read`} role="status" className="text-[11.5px] leading-[1.5] text-ink-soft empty:absolute">
            {read === 'failed' ? W.unreadDetails : ''}
          </p>

          <section aria-labelledby={`${id}-used`} className="flex flex-col gap-[5px]">
            <h3 id={`${id}-used`} aria-live="polite" className={check.kind === 'checked' && check.projects.length > 0 ? 'text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-soft' : 'text-[12.5px] text-ink-soft'}>
              {check.kind === 'checking' ? W.checking : check.kind === 'unchecked' ? check.words : check.projects.length === 0 ? W.notUsed : W.used(check.projects.length)}
            </h3>
            {check.kind === 'checked' && check.projects.length > 0 ? (
              <ul className="-mx-[11px] flex flex-col">
                {check.projects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={canvasPath(p.id)}
                      // (Story 8.5's Review) a replace on its way keeps the page, as Escape and × wait for it: it ends here, and says how
                      aria-disabled={busy === 'replace' || undefined}
                      onClick={(event) => busy === 'replace' && event.preventDefault()}
                      className={`flex items-center gap-[9px] rounded-sm p-[8px_11px] transition-colors duration-160 hover:bg-paper coarse:min-h-11 ${ring}`}
                    >
                      <span aria-hidden style={{ background: p.pack.accent, color: p.pack.surface }} className="inline-flex size-[17px] shrink-0 items-center justify-center rounded-[4px] text-[9px] font-semibold">
                        {initialOf(p.name)}
                      </span>
                      <span className="min-w-0 truncate text-[12.5px] font-medium text-ink">{p.name}</span>
                      <span className="ml-auto min-w-0 text-right text-[11px] text-ink-soft [overflow-wrap:anywhere]">{p.sections.join(' · ')}</span>
                      <ChevronRight size={11} className="shrink-0 text-line-strong" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <div className="mt-auto flex flex-col gap-[8px]">
            <div className="flex flex-wrap gap-[8px]">
              <Button id={`${id}-copy`} size={34} weight="font-medium" aria-busy={busy === 'copy' || undefined} aria-disabled={working || undefined} onClick={() => void copy()}>
                <BusyLabel pending={busy === 'copy'} busy={W.copying}>
                  <Copy size={13} strokeWidth={1.6} className="text-ink-soft" />
                  {W.copyUrl}
                </BusyLabel>
              </Button>
              <a
                id={`${id}-download`}
                href={href}
                aria-busy={busy === 'download' || undefined}
                aria-disabled={working || undefined}
                onClick={(event) => {
                  if (!followsHere(event)) return
                  event.preventDefault()
                  void download()
                }}
                className={buttonClasses('secondary', 34, 'font-medium')}
              >
                <BusyLabel pending={busy === 'download'} busy={SIGNED_WORDS.preparing}>
                  <Download size={13} strokeWidth={1.6} className="text-ink-soft" />
                  {W.download}
                </BusyLabel>
              </a>
              <Button id={`${id}-replace`} size={34} weight="font-medium" aria-busy={busy === 'replace' || undefined} aria-disabled={working || undefined} onClick={() => working || files.current?.click()}>
                <BusyLabel pending={busy === 'replace'} busy={W.replacing}>
                  <Refresh size={13} strokeWidth={1.6} className="text-ink-soft" />
                  {W.replaceFile}
                </BusyLabel>
              </Button>
              <Button id={`${id}-delete`} variant="danger-soft" size={34} weight="font-medium" aria-disabled={working || undefined} onClick={() => working || setDeleting((deletes.current += 1))}>
                <Trash size={13} strokeWidth={1.6} className="text-danger" />
                {W.delete}
              </Button>
            </div>
            {/* the replace's steps: seen, and not read out at every byte — how it ends is said below */}
            {progress === null ? null : <p id={`${id}-progress`} className="font-mono text-[11px] text-ink-soft">{progress}</p>}
            {copyHere === null ? null : (
              <input id={`${id}-url`} readOnly value={copyHere} aria-label={W.linkLabel} className="h-8 w-full rounded-sm border border-line bg-paper px-2 font-mono text-[11px] text-ink outline-none focus-visible:shadow-focus" />
            )}
            <p id={`${id}-said`} role="status" className="text-[11.5px] leading-[1.5] text-ink-soft [overflow-wrap:anywhere] empty:absolute">
              {said}
            </p>
          </div>
        </div>
        <input
          ref={files}
          type="file"
          accept={ACCEPT}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            // so choosing the same file twice is two choices
            event.target.value = ''
            if (file) void replace(file)
          }}
        />
      </dialog>
      {/* 8.4's window, over this one; beside it in the tree and never inside it, so its close is its own */}
      {deleting === 0 ? null : (
        <DeleteImage key={deleting} owner={owner} tile={image} back={`${id}-delete`} onDeleted={onDeleted} onClose={() => setDeleting((was) => (was === deleting ? 0 : was))} />
      )}
    </>
  )
}
