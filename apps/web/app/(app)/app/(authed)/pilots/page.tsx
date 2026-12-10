import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { imagePool } from '@/lib/controls-review'
import { resolveEntitlement } from '@/lib/entitlement'
import { PLANS } from '@/lib/plan'
import { currentUser } from '@/lib/supabase/server'
import { canvasRouteOn } from '@/routing'
import { PilotsPage } from './review-page'

/* ────────────────────────────────────────────────────────────────── the pilots review

   The library's designs — Story 4.10's pilots first — CHECKED BY LOOKING: each on the canvas beside its panel, switched in the canvas
   chrome between light and dark, desktop, tablet and phone, and the visitor it is viewed as — so each can be held
   up against its frame in the design export. Since Story 6.2, in any of the twelve Style Packs too (the Pack menu):
   the epic's exit, every pack on the pilots in both modes, for the owner's eye. It is `/controls`' workspace fed the library's own designs, which are
   read off `packages/library/designs/` (the directory is the list), assembled and validated here on every request,
   loudly.

   Sibling of `/controls` in every respect: internal, noindex, behind the session guard, and dynamic, because the
   guard needs the cookie store. Nothing on it is saved. */

export const metadata: Metadata = {
  title: 'Pilots review — Inflozo',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default async function PilotsReview() {
  const user = await currentUser()
  // The layout's guard has already redirected anyone without one; this is the type narrowing.
  if (!user) return null
  const [{ plan }, sent] = await Promise.all([resolveEntitlement(user.id), headers()])
  // Story 9.1a (8.2's Review) — the customer's own images behind the Image Picker, as `/controls` hands them: A1's logo is
  // the first design field that takes one. The keyboard harness's mount hands none, and its panel draws no picture field
  return <PilotsPage images={{ owner: user.id, capMb: PLANS[plan].uploadMb, pictures: canvasRouteOn(sent.get('host')), samples: imagePool(), known: [] }} />
}
