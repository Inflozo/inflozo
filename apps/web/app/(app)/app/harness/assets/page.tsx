import { notFound } from 'next/navigation'
import { Library } from '@/app/(app)/app/(authed)/assets/uploader'
import { HARNESS } from '@/lib/harness'
import { PLANS } from '@/lib/plan'

/** STORY 8.1's Review — the image library, mounted for the keyboard gate alone, so every push makes real WebPs in a real browser
 *  before it publishes (`tools/keyboard/assets.spec.mjs`). Until this the optimiser, its Safari path and the upload queue were run
 *  by the walk and by nothing else, and the walk is by hand. The page reads no library here and the spec answers its calls.
 *  `?read=failed` is the page as a database that did not answer leaves it. Outside `(authed)`, as `harness/brand` is: production
 *  answers 404 (`app-routes.test.ts`'s HARNESS_ONLY). */
export default async function HarnessAssets({ searchParams }: { searchParams: Promise<{ read?: string }> }) {
  if (!HARNESS) notFound()
  return (
    <main className="flex min-h-screen flex-col bg-paper">
      <Library owner="00000000-0000-4000-8000-0000000000aa" images={(await searchParams).read === 'failed' ? null : []} pictures="/app/canvas" capMb={PLANS.free.uploadMb} />
    </main>
  )
}
