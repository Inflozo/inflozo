import Link from 'next/link'
import { ring } from '@/components/kit/greyed'
import { canvasPath } from '@/lib/editor'
import { COMPAT_WORDS, compatSentence, noticeSentence, UPDATE_WORDS, type LibraryUpdates } from '@/lib/library-updates'
import { updatedLabel } from '@/lib/projects'
import { Placeholder } from './placeholder'
import { ProjectMenu } from './project-menu'

/**
 * S3a's card, at the state a Story 1.5 project is actually in.
 *
 * WHAT THE FRAME DRAWS AND THIS DOES NOT, because none of it exists yet: the site favicon, the
 * domain and the deploy chip (Live / Failed / Never deployed) — E3 links a site and E7 deploys
 * one. What stays is FR-B5's visible half: every project here is unlinked, so every card wears
 * "Sample content", and the updated-at line takes the slot the deploy chip has on the frame.
 *
 * THE WHOLE CARD OPENS THE PROJECT (Story 5.1): the name is the link, stretched over the card by its `::after`, so the
 * card reads as one link named for the project and the ⋯ menu, stacked above it, stays pressable on its own. The
 * address is the editor's, from `lib/editor.ts`.
 *
 * STORY 7.27a — B14a (`B Missing Surfaces.dc.html:1104-1140`): while library updates are pending for the project's linked site
 * (`updates`, `server/library-updates.ts`' rows), the marigold block `:1126-1135` sits inside the card under the badge row — ✦,
 * Updates available, its sentence and Review and redeploy at 32px, a link into the editor's Ship it (`?ship=1`, read once there) —
 * and stacked above the card's own link, as the ⋯ menu is. A phone shows the block and its sentence and no button (R-298): Ship it
 * is the editor's, which a phone does not open. Only the block is built here: the card's Live dot, domain and "shipped" date are
 * Story 13.5's (S3a's deploy chip). A card with nothing pending draws no block.
 *
 * STORY 7.27c — B14a'S COMPAT FORM (FR-C5, undrawn, extrapolated from B14a): when the only change pending is a compatibility fix
 * and nothing was edited since the ship (`updates.compat`, `compatOn`), the same block in compatibility words — ✦, Compatibility fix
 * ready, `compatSentence`, and Redeploy the fix, the same 32px link into Ship it (`?ship=1`), `phone:hidden` (R-298). Only the
 * words change.
 */
/** The columns the page selects — one type, so the `select(...)` and the card cannot drift. */
export type Project = { id: string; name: string; style_pack: unknown; updated_at: string; linked_site_id: string | null }

/** B14a's button's address: the editor, asked to open Ship it once (`editor.tsx`' `?ship`) */
export const reviewPath = (id: string): string => `${canvasPath(id)}?ship=1`

export function ProjectCard({
  project,
  now,
  atCap,
  updates = null,
}: {
  project: Project
  now: Date
  atCap: boolean
  updates?: LibraryUpdates | null
}) {
  return (
    <article className="relative overflow-hidden rounded border border-line bg-surface shadow-sm transition-[box-shadow,transform] hover:-translate-y-px hover:shadow-md">
      <Placeholder stylePack={project.style_pack} />
      <div className="flex flex-col gap-2 p-[14px_16px]">
        <div className="flex items-center justify-between gap-2">
          <h2 id={`project-name-${project.id}`} className="min-w-0 truncate text-[15px] font-semibold text-ink tablet:text-ui">
            <Link
              href={canvasPath(project.id)}
              className="outline-none after:absolute after:inset-0 after:rounded after:content-[''] focus-visible:after:shadow-focus"
            >
              {project.name}
            </Link>
          </h2>
          <div className="relative z-10 shrink-0">
            <ProjectMenu id={project.id} name={project.name} atCap={atCap} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-pill border border-line px-[9px] py-[2px] text-helper-caption text-ink-soft">
            Sample content
          </span>
          <span className="ml-auto text-[11.5px] text-ink-soft">
            {updatedLabel(project.updated_at, now)}
          </span>
        </div>
        {updates === null ? null : (
          <div data-updates={updates.compat ? 'compat' : ''} className="flex flex-col gap-2 rounded-[10px] bg-marigold-tint p-[11px_12px]">
            <div className="flex items-start gap-2">
              <span aria-hidden className="shrink-0 pt-px text-[11px] text-marigold-text">✦</span>
              <div className="flex flex-col gap-[3px]">
                <span data-updates-title className="text-[12.5px] font-semibold text-marigold-ink">{updates.compat ? COMPAT_WORDS.notice : UPDATE_WORDS.notice}</span>
                <span data-updates-sentence className="text-[11.5px] leading-[1.45] text-marigold-text">{updates.compat ? compatSentence(updates.rows) : noticeSentence(updates.rows)}</span>
              </div>
            </div>
            <Link
              data-updates-review
              href={reviewPath(project.id)}
              // every card's button says the same words: the project's name tells a screen reader's link list them apart (the review)
              aria-describedby={`project-name-${project.id}`}
              className={`relative z-10 inline-flex h-8 items-center justify-center rounded-[9px] border border-marigold-edge bg-surface text-[12.5px] font-semibold text-marigold-ink transition-colors duration-160 hover:bg-marigold-wash phone:hidden ${ring}`}
            >
              {updates.compat ? COMPAT_WORDS.redeploy : UPDATE_WORDS.review}
            </Link>
          </div>
        )}
      </div>
    </article>
  )
}
