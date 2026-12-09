import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Room } from './plan'

/**
 * STORY 8.3 — AN ACCOUNT'S IMAGE SPACE, AS THE SERVER LAST GAVE IT: the page's as it loads (`(authed)/layout.tsx`), then each upload's
 * last answer (`lib/upload-queue.ts`). Nothing here adds it up, and no page is read again for it.
 *
 * Apart from the queue because every page of the app draws the meter, and the queue brings the optimiser with it.
 */
let last: { owner: string; room: Room | null } = { owner: '', room: null }
const readers = new Set<() => void>()
const subscribe = (read: () => void) => {
  readers.add(read)
  return () => void readers.delete(read)
}

export function tellRoom(owner: string, room: Room | null) {
  last = { owner, room }
  for (const read of readers) read()
}

/** For the queue, which is nobody's component */
export const roomNow = (owner: string): Room | null => (last.owner === owner ? last.room : null)

/** What the page itself was told, and whose it is (`components/assets/room.tsx`' `RoomProvider`) */
export const RoomContext = createContext<typeof last>({ owner: '', room: null })

/** Null where the server could not say */
export function useRoom(): Room | null {
  const page = useContext(RoomContext)
  return useSyncExternalStore(
    subscribe,
    () => (last.owner === page.owner ? last.room : page.room),
    () => page.room,
  )
}
