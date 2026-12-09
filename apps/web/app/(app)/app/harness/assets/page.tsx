import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { Library } from '@/app/(app)/app/(authed)/assets/uploader'
import { RoomProvider } from '@/components/assets/room'
import { Shell } from '@/components/shell/shell'
import { HARNESS, harnessRoom } from '@/lib/harness'
import { PLANS } from '@/lib/plan'

/** STORY 8.1's Review — the image library, mounted for the keyboard gate alone, so every push makes real WebPs in a real browser
 *  before it publishes (`tools/keyboard/assets.spec.mjs`). Until this the optimiser, its Safari path and the upload queue were run
 *  by the walk and by nothing else, and the walk is by hand. The page reads no library here and the spec answers its calls.
 *  `?read=failed` is the page as a database that did not answer leaves it. Outside `(authed)`, as `harness/brand` is: production
 *  answers 404 (`app-routes.test.ts`'s HARNESS_ONLY).
 *
 *  STORY 8.2 — inside the real `Shell`, whose bar holds the search, and with six images under `x-inflozo-harness-images: on`: a
 *  header, since the search rewrites the page's own query. `x-inflozo-harness-path: /sites` is that bar as Sites has it, whose search
 *  is a navigation (the review).
 *
 *  STORY 8.3 — and the image space, as the layout hands it to every page: `x-inflozo-harness-room` (`lib/harness.ts`).
 *
 *  STORY 8.4 — and where each is used, as the library's read gives it: `Hero-shot.jpg` in two projects, `img2.jpg` in one. The delete
 *  window's two calls are the spec's to answer, as the upload's are. */

const OWNER = '00000000-0000-4000-8000-0000000000aa'
const KB = 1024
const IMAGES = [
  ['img10.jpg', 300 * KB, 'image/webp', 0],
  ['old-logo.png', 20 * KB, 'image/webp', 0],
  ['Hero-shot.jpg', 2150 * KB, 'image/webp', 2],
  ['mark.svg', 4 * KB, 'image/svg+xml', 0],
  ['img2.jpg', 310 * KB, 'image/webp', 1],
  ['a hero.webp', 90 * KB, 'image/webp', 0],
].map(([display_name, bytes, mime, used], n) => ({ id: `00000000-0000-4000-8000-00000000f00${n}`, display_name, bytes, mime, used }) as { id: string; display_name: string; bytes: number; mime: string; used: number })

export default async function HarnessAssets({ searchParams }: { searchParams: Promise<{ read?: string }> }) {
  if (!HARNESS) notFound()
  const asked = await headers()
  const images = asked.get('x-inflozo-harness-images') === 'on' ? IMAGES : []
  return (
    <RoomProvider owner={OWNER} room={harnessRoom(asked.get('x-inflozo-harness-room'))}>
      <Shell user={{ id: OWNER, email: 'harness@example.com', displayName: null }} plan="free" path={asked.get('x-inflozo-harness-path') ?? '/assets'}>
        <Library owner={OWNER} images={(await searchParams).read === 'failed' ? null : images} pictures="/app/canvas" capMb={PLANS.free.uploadMb} />
      </Shell>
    </RoomProvider>
  )
}
