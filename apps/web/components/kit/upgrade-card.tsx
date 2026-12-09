import Link from 'next/link'
import type { ReactNode } from 'react'
import { goProLabel, type PlanId } from '@/lib/plan'
import { variants } from './button'
import { ring } from './greyed'

/**
 * D4b's call to action, as D4b draws it: a SOLID GOLD BUTTON — 38px, radius 12, 13.5px/600,
 * white on gold — on the warm tinted card below. It was built as S3c's quieter marigold-tint
 * pill so that one call to action had one look, and the owner read the result as the card not
 * being prominent enough (his finding 3, 2026-09-06). The frame is what he is owed, and S3c's
 * tile in the grid keeps its own pill because that is what S3 draws there.
 *
 * The fill is `marigold-solid`, which is the frame's HOVER gold rather than its resting one:
 * white on the resting gold is 3.61:1 and fails WCAG AA at this size, so the shade is the
 * frame's own next one down (4.74:1) and the hover goes one further to `marigold-text`
 * (5.54:1). Both values are the frame's, and globals.css carries them by name — no hex reaches
 * a .tsx, which is the token gate's whole point. THE OWNER RULED FOR THIS SHADE on 2026-09-06
 * (spec question 4, option 1), so it is settled and not a placeholder. Since Story 7.3 the fill is
 * the Kit's `marigold` variant, which D5f's Delete section wears too — one spelling of the gold.
 */
const GoPro = () => (
  <Link
    href="/billing"
    className={`inline-flex h-[38px] shrink-0 items-center rounded px-[18px] text-[13.5px] font-semibold transition-colors ${variants.marigold} ${ring}`}
  >
    {goProLabel()}
  </Link>
)

/**
 * D4b :160 — THE UPGRADE CARD: the warm tinted card, hairline and fill both the frame's, with the plan's sentence and one under it.
 * One look wherever a limit is met: the New project sheet's, which it was private to until Story 8.3, and the image library's. Pro has
 * no Go Pro, because there is nothing further to sell.
 *
 * `id` is the first sentence's, and `{id}-reason` the second's, for a control the limit has greyed (`greyed.ts`).
 */
export function UpgradeCard({ id, plan, sentence, children }: { id: string; plan: PlanId; sentence: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-[13px] rounded border border-marigold-line bg-marigold-tint-soft p-[14px_16px]">
      <div className="flex flex-1 flex-col gap-[3px]">
        <span id={id} className="text-[13.5px] font-semibold text-ink">
          {sentence}
        </span>
        <span id={`${id}-reason`} className="text-control-label leading-[1.5] text-ink-soft-aa">
          {children}
        </span>
      </div>
      {plan === 'free' ? <GoPro /> : null}
    </div>
  )
}
