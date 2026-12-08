'use client'

import { Button, IconButton } from '@/components/kit/button'
import { X } from '@/components/kit/icons'
import { Progress } from '@/components/kit/loading'
import { BusyLabel } from '@/components/kit/submit'
import { ASSET_WORDS as W } from '@/lib/assets'
import { dropLine, HEADING, lineId, tryAgain, type Line, type State } from '@/lib/upload-queue'

/* ───────── STORY 8.1 — WHAT THE QUEUE SHOWS AND SAYS. Story 8.2 moved it here, as it was, from the Assets page: the editor's Image
   Picker draws it too. */

export function Uploads({ lines }: { lines: readonly Line[] }) {
  return lines.length === 0 ? null : (
    <ul aria-label="Uploads" className="flex flex-col rounded border border-line bg-surface px-4 shadow-sm">
      {lines.map((line) => (
        <UploadLine key={line.key} line={line} />
      ))}
    </ul>
  )
}

export const UploadsSaid = ({ said }: { said: State['said'] }) => (
  <div role="log" aria-label="Uploads, as they happen" className="sr-only">
    {said.map((s) => (
      <p key={s.key}>{s.words}</p>
    ))}
  </div>
)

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
