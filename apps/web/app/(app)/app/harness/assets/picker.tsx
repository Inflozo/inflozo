'use client'

import { useState } from 'react'
import { ImagePicker } from '@/components/controls/image-picker'
import type { LibraryImage } from '@/server/asset-list'

/** STORY 8.5 — THE EDITOR'S IMAGE PICKER ON THE ASSETS PAGE, for the keyboard gate alone (`x-inflozo-harness-picker: on`): the picker and
 *  S10d in one tab, so what S10d renames or replaces is seen reaching the picker's row, its last read and the queue's `added` through the
 *  queue's `revised`, as it does when a customer goes from Assets to an editor without a reload. `known` is the slot's image as the editor's
 *  server read it on open, which is never read again: what the tab has made of it since must win over it (`mine`). */
export function HarnessPicker({ owner, value, capMb, known }: { owner: string; value: string; capMb: number; known: readonly LibraryImage[] }) {
  const [chosen, setChosen] = useState<string | null>(value)
  return (
    <div className="w-[280px] p-[14px]">
      <ImagePicker id="harness-picture" label="Picture" value={chosen} source={{ owner, capMb, pictures: '/app/canvas', samples: [], known }} onChange={setChosen} />
    </div>
  )
}
