import { notFound } from 'next/navigation'
import { ProjectCard } from '@/app/(app)/app/(authed)/project-card'
import { DuplicateScope } from '@/app/(app)/app/(authed)/project-menu'
import { HARNESS, HARNESS_FIX_LOG } from '@/lib/harness'
import { compatOn, updatesFor } from '@/server/library-updates'

/** STORY 7.27c — B14a's compat form, mounted for the keyboard gate alone, so `pnpm keyboard`'s floor rows measure the card's block
 *  against B14a (`B Missing Surfaces.dc.html:1104-1140`) on every commit: Projects reads a session and a database the harness has
 *  none of, and no real compatibility fix exists to plant one on production (R-304). Its own page, outside `(authed)`, as
 *  `harness/brand` is: production answers 404 (`app-routes.test.ts`'s HARNESS_ONLY).
 *
 *  THE REAL `ProjectCard` in the real `DuplicateScope`, twice, at the frame's 340: one whose only pending change is the harness's
 *  handed compatibility fix (`compatOn`'s own answer over `HARNESS_FIX_LOG`, `compat: true`), and the control — 7.27a's ordinary
 *  Updates available (`updatesFor` from release 1). Nothing here reads or writes: the cards' links lead into the editor harness's
 *  address space only by their path. */
const MANIFEST = [{ sectionId: 'harness', designId: 'a17/1', template: 'index.hbs' }]
const project = (id: string, name: string) => ({ id, name, style_pack: null, updated_at: '2026-11-30T00:00:00.000Z', linked_site_id: 'harness-site' })

export default async function HarnessCard() {
  if (!HARNESS) notFound()
  const compat = await compatOn({
    connected: true,
    baseline: { library_version: String(HARNESS_FIX_LOG.releases.length - 1), variant_manifest: MANIFEST, edits_sha256: 'harness' },
    preset: 'paper',
    edits: async () => 'harness',
  }, HARNESS_FIX_LOG)
  const now = new Date('2026-11-30T12:00:00.000Z')
  return (
    <main className="flex gap-5 bg-paper p-6">
      <DuplicateScope>
        <div data-harness-card="compat" className="w-[340px]">
          <ProjectCard project={project('00000000-0000-4000-8000-0000000c0a01', 'Compat test')} now={now} atCap={false} updates={compat} />
        </div>
        <div data-harness-card="updates" className="w-[340px]">
          <ProjectCard project={project('00000000-0000-4000-8000-0000000c0a02', 'Library test')} now={now} atCap={false} updates={updatesFor({ since: 1, manifest: MANIFEST, preset: 'paper' })} />
        </div>
      </DuplicateScope>
    </main>
  )
}
