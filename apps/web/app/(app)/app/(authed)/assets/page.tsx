import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { resolveEntitlement } from '@/lib/entitlement'
import { PLANS } from '@/lib/plan'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { canvasRouteOn } from '@/routing'
import { readImages } from '@/server/asset-list'
import { Library } from './uploader'

/* ───────── STORY 8.1 — S10 Assets.dc.html S10a and S10b, and D8 Editor Below 1440.dc.html D8d.

   Every image is read here, once, through the USER'S OWN SESSION (`server/asset-list.ts`, Story 8.2), and the search, the filter and
   the sort run over them in the browser. A tile's picture is the canvas's own-image route (Story 7.29), a 302 to a signed URL: no
   bucket is public.

   The meter and the quota are Story 8.3's, the layout's for every page (`components/assets/room.tsx`). Since Story 8.4 each tile says how
   many projects use it (the usage index, read with the library) and its ⋯ deletes it (`components/assets/delete-image.tsx`). Since Story
   8.5 a tile opens S10d, its details, with rename, Copy URL, Download and Replace file beside Delete
   (`components/assets/image-details.tsx`); what they change the page draws over this one read, which is never made again. */

export const metadata: Metadata = {
  title: 'Assets · Inflozo',
  robots: { index: false, follow: false },
}

export default async function Assets() {
  const user = await currentUser()
  // The layout's guard has already redirected anyone without one; this is the type narrowing.
  if (!user) return null

  const [images, { plan }, sent] = await Promise.all([readImages(await supabaseServer()), resolveEntitlement(user.id), headers()])

  return (
    <Library
      owner={user.id}
      // A FAILED READ IS NOT AN EMPTY LIBRARY: null, never `[]`, or someone with images would be shown the first-run zone
      images={images}
      pictures={canvasRouteOn(sent.get('host'))}
      capMb={PLANS[plan].uploadMb}
    />
  )
}
