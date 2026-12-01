import { Check } from './icons'
import { ring } from './greyed'

/** STORY 7.20a — D1d's 18px box, lifted into the Kit by STORY 7.30 because a second surface needs it (B19's checklist rows): a
 *  NATIVE checkbox (`link-picker.tsx`'s precedent), drawn as both frames draw it — hollow on `line-strong`, then filled ink under the
 *  white tick. Greyed is `aria-disabled` with its reason beside it, never `disabled` (R-98): the caller's handler decides that a
 *  press changes nothing. Named by `labelledBy`, or by the `<label>` it sits in when there is none. `className` places the box in
 *  its row (D1d's `mt-[2px]`). */
export function CheckBox({ id, checked, onChange, greyed = false, labelledBy, describedBy, className = '' }: {
  id?: string; checked: boolean; onChange: () => void; greyed?: boolean; labelledBy?: string; describedBy?: string; className?: string
}) {
  return (
    <span className={`relative inline-flex size-[18px] shrink-0 ${className}`}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-disabled={greyed || undefined}
        className={`peer size-[18px] appearance-none rounded-[5px] border-[1.5px] ${greyed ? 'cursor-not-allowed border-grey-border bg-paper' : 'cursor-pointer border-line-strong bg-surface'} checked:border-ink checked:bg-ink ${ring}`}
      />
      <Check aria-hidden size={11} strokeWidth={3} className="pointer-events-none absolute inset-0 m-auto hidden text-surface peer-checked:block" />
    </span>
  )
}
