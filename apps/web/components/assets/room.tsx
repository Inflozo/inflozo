'use client'

import { useLayoutEffect, useMemo, type ReactNode } from 'react'
import { UpgradeCard } from '@/components/kit/upgrade-card'
import { ASSET_WORDS as W, spaceLabel, usedLabel } from '@/lib/assets'
import { isFull, storageBytes, storageLabel, storageSentence, type Room } from '@/lib/plan'
import { RoomContext, tellRoom, useRoom } from '@/lib/room'
import type { Line } from '@/lib/upload-queue'

/* ───────── STORY 8.3 — THE IMAGE SPACE, AS EVERY PAGE DRAWS IT: the meter, and D4b's upgrade card where there is no room. */

/** The page's own number, for everything under it: the shell's meter and its Upload, the Assets page, and the editor's picker. One
 *  from the server anew, a page loaded or read again, takes the place of whatever an upload answered before it. */
export function RoomProvider({ owner, room, children }: { owner: string; room: Room | null; children: ReactNode }) {
  useLayoutEffect(() => tellRoom(owner, room), [owner, room])
  return <RoomContext value={useMemo(() => ({ owner, room }), [owner, room])}>{children}</RoomContext>
}

/** Gold from here */
const NEARLY = 90

/** S10a's meter in the side menu, S3's in ☰, and at 390, undrawn, the Assets page's own. A number that could not be read draws none:
 *  it is never a zero. */
export function Meter({ at }: { at: 'menu' | 'drawer' | 'page' }) {
  const room = useRoom()
  if (room === null) return null
  const percent = Math.min(100, (room.used / storageBytes(room.plan)) * 100)
  return (
    <div
      role="meter"
      aria-label={W.meter}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.floor(percent)}
      aria-valuetext={spaceLabel(room)}
      className={`flex flex-col gap-[6px] ${at === 'page' ? '' : 'p-[8px_12px_4px]'}`}
    >
      <div className="h-1 overflow-hidden rounded-[2px] bg-line">
        <div style={{ width: `${percent}%` }} className={`h-full rounded-[2px] ${percent >= NEARLY ? 'bg-marigold-glyph' : 'bg-ink'}`} />
      </div>
      <span className={`text-ink-soft ${at === 'menu' ? 'text-helper-caption' : 'text-control-label'}`}>
        <span className="font-mono">{usedLabel(room)}</span> of {storageLabel(room.plan)}
      </span>
    </div>
  )
}

/** The card's id, and `{id}-reason` its second sentence's. A greyed Upload says the same sentence, as its own (`shell.tsx`) */
export const NO_ROOM = 'assets-no-room'

/** The card, once on a surface however many files were refused: while the library is full, and while a line says its file did not fit */
export function RoomCard({ lines }: { lines: readonly Line[] }) {
  const room = useRoom()
  if (room === null || !(isFull(room) || lines.some((l) => l.noRoom))) return null
  return (
    <UpgradeCard id={NO_ROOM} plan={room.plan} sentence={storageSentence(room.plan)}>
      {isFull(room) ? W.uploadsOff : W.kept}
    </UpgradeCard>
  )
}
