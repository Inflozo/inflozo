import { CHANGELOG, LIBRARY_VERSION, type Changelog } from '@inflozo/library'
import type { Room } from './plan'

/** Story 5.9 (R-146) — the ONE switch the keyboard harness answers to, read in one place so the page and the canvas
 *  route cannot disagree about it. The gate (`tools/keyboard/run-keyboard-gate.sh`) sets it on the `next dev` it
 *  boots; nothing in production sets it, so both harness routes answer "not found" there and the deployed walk
 *  asserts that they do. */
export const HARNESS = process.env.INFLOZO_HARNESS === '1'

/** STORY 7.27c — the changelog the harness HANDS `compatOn` for `x-inflozo-harness-ship: compat` (and the journeys their expected
 *  rows): the record as committed, then one release more whose only entry is a compatibility fix on Three Up. No such release is
 *  in the real record — no pretend fix is ever committed (R-304) — so this one lives only here, and nothing in production reads it */
export const HARNESS_FIX_LOG: Changelog = {
  releases: [
    ...CHANGELOG.releases,
    { version: LIBRARY_VERSION + 1, date: '2026-12-01', entries: [{ kind: 'compatibility fix', ids: ['a17/1'], prose: 'Photos line up again under a newer Ghost.' }], digests: { 'a17/1': 'f'.repeat(64) } },
  ],
}

/** STORY 8.3 — `x-inflozo-harness-room: <free|pro> <bytes used>`, the image space the harness's Assets page and editor are drawn with.
 *  None, or one that does not read, is a space the server could not read: no meter, and uploads as before. */
export function harnessRoom(header: string | null): Room | null {
  const [plan, used] = header?.split(' ') ?? []
  return (plan === 'free' || plan === 'pro') && Number.isSafeInteger(Number(used)) ? { plan, used: Number(used) } : null
}
