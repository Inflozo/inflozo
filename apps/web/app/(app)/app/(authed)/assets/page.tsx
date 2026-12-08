import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { resolveEntitlement } from '@/lib/entitlement'
import { PLANS } from '@/lib/plan'
import { currentUser, supabaseServer } from '@/lib/supabase/server'
import { canvasRouteOn } from '@/routing'
import type { Tile } from '@/server/asset-upload'
import { Library } from './uploader'

/* ───────── STORY 8.1 — S10 Assets.dc.html S10a and S10b, and D8 Editor Below 1440.dc.html D8d.

   The images are read through the USER'S OWN SESSION, so RLS scopes the list; `(user_id, created_at desc)` is the index the order
   is the shape of. A tile's picture is the canvas's own-image route (Story 7.29), a 302 to a signed URL: no bucket is public.

   ABSENT, each another story's and absent rather than greyed: search, filter and sort (8.2), the meter and the quota (8.3), the
   used-in chip and delete (8.4), details, rename, replace and the card's ⋯ (8.5).

   ponytail: every image, in one read, which PostgREST caps at a thousand rows; 8.2's grid is where paging belongs. */

export const metadata: Metadata = {
  title: 'Assets · Inflozo',
  robots: { index: false, follow: false },
}

export default async function Assets() {
  const user = await currentUser()
  // The layout's guard has already redirected anyone without one; this is the type narrowing.
  if (!user) return null

  const [{ data, error }, { plan }, sent] = await Promise.all([
    (await supabaseServer())
      .from('assets')
      .select('id, display_name, bytes, mime')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false }),
    resolveEntitlement(user.id),
    headers(),
  ])
  if (error) console.error('assets: the library could not be read', { code: error.code })

  return (
    <Library
      owner={user.id}
      // A FAILED READ IS NOT AN EMPTY LIBRARY: null, never `[]`, or someone with images would be shown the first-run zone
      images={error ? null : ((data ?? []) as Tile[])}
      pictures={canvasRouteOn(sent.get('host'))}
      capMb={PLANS[plan].uploadMb}
    />
  )
}
