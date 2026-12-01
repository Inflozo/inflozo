import type { ReactNode } from 'react'
import { greyedProps, labelTone, reason, ring, type Greyed } from './greyed'

/* Editor Sidebar Kit.dc.html:99 — toggle, 36×20, coral when on.
   Greyed (P0-0): the track goes grey, the knob goes paper, and the toggle shows the state
   IN FORCE — not the state the user last chose.

   Story 4.5: `onToggle` makes it live; a greyed toggle answers nothing. No hooks.

   Story 5.22 — ON A TOUCH SCREEN, INSIDE THE EDITOR, D8a's switch: 52 × 30 with a 24px knob 3px in, in a row at least
   44px tall (`D8 Editor Below 1440.dc.html:152`, `:156`). A switch is the one control the editor's 44px rule exempts,
   because the frame draws it wider than tall; so it is sized here, and only there (`in-[[data-editor]]`) — /kit and
   /controls keep 36 × 20, as a fine pointer does everywhere (D8b). The classes are written out whole: Tailwind finds a
   class by reading it, never by building it.

   Story 7.28 — TWO PROPS, for D6a's Credits row (`D6 Theme Settings Completed.dc.html:125-130`), the first page switch with a
   sentence under its label (Story 10.82's Sharing switches are extrapolated from the same row):
   - `helper`: the sentence under the label, in the left column — the label 12.5/500 in ink, the helper 11px soft, both
     `ink-faint` when greyed (D6b `:252-253`) — with the switch top-aligned 2px down beside them, and the switch described by it.
   - `busy`: the switch's save is in flight (R-98) — `aria-busy` and `aria-disabled`, never `disabled`, so it keeps its tab stop,
     and a press is ignored until the save answers.
   Callers that pass neither draw exactly what they drew. */

export function Toggle({
  id,
  label,
  checked = false,
  greyed,
  aside,
  helper,
  busy = false,
  onToggle,
}: {
  id: string
  label: string
  checked?: boolean
  greyed?: Greyed
  aside?: ReactNode
  /** Story 7.28 — D6a's sentence under the label; the row becomes two columns, the switch top-aligned. That row draws no `aside`
   *  and takes the settings page's fine-pointer size: no caller passes both, and no helper row is drawn in the editor yet */
  helper?: ReactNode
  /** Story 7.28 (R-98) — its save is in flight: `aria-busy` + `aria-disabled`, and `onToggle` is not called */
  busy?: boolean
  onToggle?: (next: boolean) => void
}) {
  const greyedAria = greyedProps(id, greyed)
  const described = [helper === undefined ? null : `${id}-helper`, greyed ? `${id}-reason` : null].filter((x) => x !== null).join(' ')
  const button = (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={onToggle && !greyed && !busy ? () => onToggle(!checked) : undefined}
      className={`relative h-5 w-9 rounded-thumb coarse:in-[[data-editor]]:h-[30px] coarse:in-[[data-editor]]:w-[52px] coarse:in-[[data-editor]]:rounded-pill ${ring} ${
        greyed ? 'cursor-not-allowed bg-grey-track' : checked ? 'bg-coral' : 'bg-line-strong'
      } ${helper === undefined ? '' : 'mt-[2px] shrink-0'}`}
      {...greyedAria}
      aria-describedby={described || undefined}
    >
      <span
        aria-hidden
        className={`absolute top-[2px] size-4 rounded-full shadow-sm coarse:in-[[data-editor]]:top-[3px] coarse:in-[[data-editor]]:size-6 ${greyed ? 'bg-paper' : 'bg-surface'} ${
          checked ? 'right-[2px] coarse:in-[[data-editor]]:right-[3px]' : 'left-[2px] coarse:in-[[data-editor]]:left-[3px]'
        }`}
      />
    </button>
  )
  return (
    <div className="flex flex-col gap-[5px]">
      {helper === undefined ? (
        <div className="flex items-center justify-between coarse:in-[[data-editor]]:min-h-11">
          <span className={`flex items-center gap-[6px] text-control-label font-medium ${labelTone(greyed)}`}>
            <span id={`${id}-label`}>{label}</span>
            {aside}
          </span>
          {button}
        </div>
      ) : (
        <div className="flex items-start gap-[11px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <span id={`${id}-label`} className={`text-[12.5px] font-medium ${greyed ? 'text-ink-faint' : 'text-ink'}`}>{label}</span>
            <span id={`${id}-helper`} className={`text-[11px] leading-[1.5] text-pretty ${greyed ? 'text-ink-faint' : 'text-ink-soft-aa'}`}>{helper}</span>
          </div>
          {button}
        </div>
      )}
      {reason(id, greyed)}
    </div>
  )
}
