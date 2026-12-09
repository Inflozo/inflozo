'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/kit/button'
import { closeOnBackdrop, deleteSheet, openOnCancel, title } from '@/components/kit/dialog'
import { Trash } from '@/components/kit/icons'
import { BusyLabel } from '@/components/kit/submit'
import { ASSET_WORDS as W } from '@/lib/assets'
import { initialOf } from '@/lib/data-group'
import { localUses } from '@/lib/local-store'
import { Answered, deleteImage, usageOf } from '@/lib/upload-queue'
import type { Tile } from '@/server/asset-upload'
import type { Using } from '@/server/asset-usage'

/* ───────── STORY 8.4 — S10c, DELETE IN USE (`S10 Assets.dc.html`): the danger disc and its trash, "Delete {name}?", the sentence, the
   projects that use the image with their sections, and Cancel beside the danger Delete image. Serious: no jokes on this surface
   (Appendix H).

   Undrawn, so extrapolated (R-74): the window with no list (an image used nowhere), while it checks, when the check fails, and at 390,
   where the sheet keeps the 10px gutter every sheet does and the list scrolls inside it.

   IT CHECKS FIRST, AND OFFERS DELETE ONLY AFTER: the server's index (`assets/usage`) never alone, for this browser's own unsent copy of
   a project may name the image where no save has told the index yet — so every project whose local copy names it is asked about too
   (`localUses`), and listed. A check that could not run offers no Delete. EVERY DELETE CONFIRMS, an unused image's too, and the window
   opens on Cancel (UX-DR14): Escape, Cancel and the backdrop close it, and focus goes back to the ⋯ that opened it. */

type Check = { kind: 'checking' } | { kind: 'checked'; projects: Using[] } | { kind: 'unchecked'; words: string }

export function DeleteImage({ owner, tile, back, onDeleted, onClose }: { owner: string; tile: Tile; back: string; onDeleted: (tile: Tile) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [check, setCheck] = useState<Check>({ kind: 'checking' })
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const id = `delete-${tile.id}`

  useEffect(() => {
    openOnCancel(dialog.current)
    let alive = true
    localUses(owner, tile.id)
      .then(async (local) => {
        const projects = await usageOf(owner, tile.id, local.map((l) => l.projectId))
        // what this browser's own copy names, added to what the stored docs name
        return projects.map((p) => ({ ...p, sections: [...new Set([...p.sections, ...(local.find((l) => l.projectId === p.id)?.sections ?? [])])] }))
      })
      .then(
        (projects) => alive && setCheck({ kind: 'checked', projects }),
        (error) => alive && setCheck({ kind: 'unchecked', words: error instanceof Answered && error.status === 401 ? W.signedOutDelete : W.unchecked }),
      )
    return () => {
      alive = false
    }
  }, [owner, tile.id])

  const ready = check.kind === 'checked'
  const go = async () => {
    if (!ready || deleting) return
    setDeleting(true)
    setFailed(null)
    try {
      await deleteImage(owner, tile.id)
      onDeleted(tile)
    } catch (error) {
      setFailed(error instanceof Answered && error.status === 401 ? W.signedOutDelete : W.notDeleted(tile.display_name))
      setDeleting(false)
    }
  }

  const sentence = check.kind === 'checking' ? W.checking : check.kind === 'unchecked' ? check.words : check.projects.length === 0 ? W.unused : W.inUse(check.projects.length)
  return (
    <dialog
      ref={dialog}
      // a delete on its way is waited for — by Escape, Cancel and the backdrop alike: the window says how it ended (8.4's Review)
      onClick={(event) => deleting || closeOnBackdrop(event)}
      onCancel={(event) => deleting && event.preventDefault()}
      onClose={() => {
        // (Story 8.5's Review) a second Escape is not refused — a close watcher lets a page refuse one cancel per user activation, and Escape
        // is none — so a delete on its way opens the window again, and it still says how the delete ended
        if (deleting) return dialog.current?.showModal()
        // the browser gives the keyboard's place back as the window closes; where it could not (a menu's row), it goes to `back`. Never
        // taken from where it has moved since: this event arrives a task later (Story 8.5's Dev: it took the ⋯ back from a tile focused
        // meanwhile, as S10d's close no longer does)
        const at = document.activeElement
        if (at === null || at === document.body || dialog.current?.contains(at)) document.getElementById(back)?.focus()
        onClose()
      }}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-says`}
      className={deleteSheet}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden className="inline-flex size-[38px] shrink-0 items-center justify-center rounded-full bg-danger-tint text-danger">
          <Trash size={17} strokeWidth={1.8} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={`${id}-title`} className={`${title} wrap-anywhere`}>
            {W.deleteTitle(tile.display_name)}
          </h2>
          <p id={`${id}-says`} aria-live="polite" className="text-ui-dense leading-[1.5] text-ink-soft">
            {sentence}
          </p>
        </div>
      </div>
      {check.kind === 'checked' && check.projects.length > 0 ? (
        <ul aria-label="Projects" className="overflow-hidden rounded-thumb border border-line">
          {check.projects.map((p) => (
            <li key={p.id} className="flex items-center gap-[10px] border-b border-line p-[10px_13px] last:border-b-0">
              <span aria-hidden style={{ background: p.pack.accent, color: p.pack.surface }} className="inline-flex size-[18px] shrink-0 items-center justify-center rounded-[4px] text-[9px] font-semibold">
                {initialOf(p.name)}
              </span>
              <span className="min-w-0 truncate text-ui-dense font-medium text-ink">{p.name}</span>
              <span className="ml-auto min-w-0 text-right text-[11px] text-ink-soft [overflow-wrap:anywhere]">{p.sections.join(' · ')}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {failed === null ? null : (
        <p role="alert" className="text-helper-caption leading-[1.5] text-danger-text">
          {failed}
        </p>
      )}
      <div className="flex justify-end gap-[10px]">
        <Button type="button" variant="secondary" size={38} weight="font-medium" data-cancel aria-disabled={deleting || undefined} onClick={() => deleting || dialog.current?.close()}>
          {W.cancel}
        </Button>
        {/* `aria-disabled`, never `disabled` (R-98): greyed while it checks or could not, with the sentence as its reason, and busy while
            it deletes — in the Tab order and announced either way */}
        <Button
          type="button"
          variant="danger"
          size={38}
          aria-disabled={!ready || deleting || undefined}
          aria-busy={deleting || undefined}
          aria-describedby={ready ? undefined : `${id}-says`}
          onClick={() => void go()}
          className={ready ? '' : 'opacity-45'}
        >
          <BusyLabel pending={deleting} busy={W.deleting}>
            {W.deleteImage}
          </BusyLabel>
        </Button>
      </div>
    </dialog>
  )
}
