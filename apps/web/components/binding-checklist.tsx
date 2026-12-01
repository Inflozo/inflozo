'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { markBinding, sawBinding } from '@/app/(app)/app/(authed)/projects/[id]/(editor)/actions'
import { CheckBox } from '@/components/kit/check-box'
import { ring } from '@/components/kit/greyed'
import { Check, ChevronDown, ChevronUp } from '@/components/kit/icons'
import { adminAt } from '@/lib/paywall'
import { useSaid } from '@/lib/renders'
import { BINDING_WORDS as W, type Binding } from '@/lib/template-binding'

/* ───────── STORY 7.30 — B19, THE TEMPLATE CHECKLIST (FR-I6), from `B Missing Surfaces.dc.html` B19 · MEMBERSHIP PAGE BINDING
   (`:1816-1907`) as EXPERIENCE A7 item 1 corrects it (R-74): the 15px title and its intro, three numbered 19px discs, step 1's chip
   (the file in mono, a 1px rule, "Ghost shows it as {label}"), the "We can't see whether you did this" box, the rows (an 18px box, a
   600 label, the mono file at the right), the 272px sketch of Ghost's page settings with the Template dropdown open, and the footer
   with **Open Ghost pages** — in the frame's tokens through the Kit's (`globals.css`; the frame's darkest body grey is `ink`, as B16 reads it).

   TWO DEPARTURES FROM THE FIXTURE, BOTH THE SPEC'S. The words are the deploy's: each row's label is Ghost's own (`ghostLabel`), so
   R-129's first membership row reads "Signup", and steps 1 and 2 name the first row still unticked, else the first (R-315). And the layout follows the card's WIDTH, a
   container query extrapolated from the frame: at 640px or more the sketch sits right of the steps as drawn; narrower — the 520px
   wizard, a phone — it drops below them.

   IT IS A CHECKLIST THE USER MARKS. Each box is a native checkbox in its row's `<label>`, nothing ticks one for the user, and no
   word claims Inflozo saw a binding. A tick is optimistic: the box flips at once and the row is `aria-busy` while `markBinding`
   writes it on every deploy to the site (R-98); refused, it turns back and `saveFailed` is said politely. Mounting it stamps the
   deploy "opened" (`sawBinding`, once per mount), which is why the switcher's host mounts it only while its dialog is open.

   THREE HOSTS AND NO FOURTH (Ask First): the deploy wizard's Live ending, the Template switcher's dialog and the site card's
   disclosure on Sites. It is never a modal of its own. `onMarked` tells a host that keeps its own count (the switcher) of a tick
   that landed. */

export function BindingChecklist({ binding, siteUrl, heading: Heading = 'h3', onMarked, mark = markBinding, saw = sawBinding }: {
  binding: Binding
  /** the live site's address, `sites.url` — "Open Ghost pages" is its admin's Pages list */
  siteUrl: string
  /** the title's level in its host's outline */
  heading?: 'h2' | 'h3'
  onMarked?: (file: string, done: boolean) => void
  /** the two writes, the real actions unless a host hands its own — the keyboard harness's, which answer with no database */
  mark?: typeof markBinding
  saw?: typeof sawBinding
}) {
  const id = useId()
  const [rows, setRows] = useState(binding.rows)
  const [busy, setBusy] = useState<ReadonlySet<string>>(() => new Set())
  const [said, say] = useSaid()
  const stamped = useRef(false)

  // "opened" is the card drawn in front of the user — once per mount, from any host; a failure is logged and never shown
  useEffect(() => {
    if (stamped.current) return
    stamped.current = true
    saw(binding.deployId).then(
      (answer) => { if (!answer.ok) console.error('binding-checklist: the checklist was not stamped opened') },
      () => console.error('binding-checklist: the checklist was not stamped opened'),
    )
  }, [binding.deployId, saw])

  const toggle = async (file: string, done: boolean) => {
    if (busy.has(file)) return
    const set = (to: boolean) => setRows((rs) => rs.map((r) => (r.file === file ? { ...r, done: to } : r)))
    set(done)
    setBusy((b) => new Set(b).add(file))
    const answer = await mark({ deployId: binding.deployId, file, done }).catch(() => {
      console.error('binding-checklist: the tick was not sent')
      return { ok: false }
    })
    setBusy((b) => {
      const next = new Set(b)
      next.delete(file)
      return next
    })
    if (answer.ok) {
      // a tick that lands clears an earlier failure's sentence (the review, 2026-12-01): it no longer says what is true
      if (said.words !== '') say('')
      return void onMarked?.(file, done)
    }
    set(!done)
    say(W.saveFailed)
  }

  /** R-315 (owner, 2026-12-01): steps 1 and 2 and the sketch's choice name the first row not yet ticked — the step that is left —
   *  and the first row once every one is */
  const first = rows.find((r) => !r.done) ?? rows[0]
  const labels = rows.map((r) => r.label)
  const step = 'mt-px inline-flex size-[19px] shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-surface'
  return (
    <section data-binding-checklist={binding.deployId} aria-labelledby={`${id}-title`} className="@container flex w-full flex-col overflow-hidden rounded border border-line bg-surface shadow-sm">
      <div className="flex flex-col gap-[6px] border-b border-line-faint p-[18px_20px]">
        <Heading id={`${id}-title`} className="m-0 text-[15px] font-semibold text-ink">{W.title}</Heading>
        <p className="text-[12.5px] leading-[1.55] text-ink-mid">
          {W.designed}{' '}
          {labels.map((label, i) => (
            <span key={i}>
              {i === 0 ? '' : i === labels.length - 1 ? ' and ' : ', '}
              <span className="font-semibold">{label}</span>
            </span>
          ))}
          . {W.pickEach(labels.length)}
        </p>
      </div>
      <div className="flex flex-col gap-5 p-[16px_20px] @min-[640px]:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {/* an ordered list in the markup, as B16's steps are — `role="list"` because Safari drops a list's semantics under
              `list-style: none` */}
          <ol role="list" className="flex list-none flex-col gap-3 p-0">
            <li className="flex items-start gap-[11px]">
              <span aria-hidden className={step}>1</span>
              <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
                <span className="text-[12.5px] leading-[1.5] text-ink">{W.step1}</span>
                {first === undefined ? null : (
                  /* the frame's chip never wraps its two halves apart: each wraps inside itself, the rule between them */
                  <div className="flex items-center gap-[9px] rounded-sm border border-line bg-paper-raised p-[8px_10px]">
                    <span className="min-w-0 font-mono text-[11px] text-ink [font-variant-ligatures:none]">{first.file}</span>
                    <span aria-hidden className="h-3 w-px shrink-0 bg-line" />
                    <span className="min-w-0 text-[11px] text-ink-soft-aa">
                      {W.shownAs} <span className="font-semibold text-ink">{first.label}</span>
                    </span>
                  </div>
                )}
              </div>
            </li>
            <li className="flex items-start gap-[11px]">
              <span aria-hidden className={step}>2</span>
              <span className="flex-1 text-[12.5px] leading-[1.5] text-ink">
                {W.step2Lead} <span className="font-semibold">{first?.label}</span> {W.step2Tail}
              </span>
            </li>
            <li className="flex items-start gap-[11px]">
              <span aria-hidden className={step}>3</span>
              <span className="flex-1 text-[12.5px] leading-[1.5] text-ink">{W.step3}</span>
            </li>
          </ol>
          <div className="flex flex-col gap-1 rounded-thumb border border-line bg-paper-raised p-[11px_12px]">
            <span className="text-[12px] font-semibold text-ink">{W.cantSee}</span>
            <span className="text-[11.5px] leading-[1.5] text-ink-soft-aa">{W.cantSeeWhy}</span>
          </div>
          <ul role="list" className="flex list-none flex-col gap-[7px] p-0">
            {rows.map((r) => (
              <li key={r.file}>
                <label
                  data-binding-row={r.file}
                  data-done={r.done || undefined}
                  aria-busy={busy.has(r.file) || undefined}
                  className={`flex cursor-pointer items-center gap-[10px] rounded-[9px] border border-line p-[9px_11px] transition-colors duration-[160ms] ease-out hover:border-line-strong ${r.done ? 'bg-paper-raised' : 'bg-surface'}`}
                >
                  <CheckBox checked={r.done} onChange={() => void toggle(r.file, !r.done)} />
                  <span className={`text-[12.5px] font-semibold ${r.done ? 'text-ink-soft-aa' : 'text-ink'}`}>{r.label}</span>
                  <span className="ml-auto truncate pl-2 font-mono text-[10.5px] text-ink-soft-aa [font-variant-ligatures:none]">{r.file}</span>
                </label>
              </li>
            ))}
          </ul>
          <p data-binding-said aria-live="polite" className={said.words === '' ? 'sr-only' : 'text-[11.5px] leading-[1.5] text-danger-text'}>
            <span key={said.n}>{said.words}</span>
          </p>
        </div>
        <Sketch options={binding.offered} chosen={first?.label ?? W.sketchDefault} />
      </div>
      <div className="flex flex-wrap items-center gap-[10px] border-t border-line-faint bg-paper-raised p-[12px_20px]">
        <span className="min-w-[200px] flex-1 text-[11.5px] text-ink-soft">{W.footer}</span>
        <a
          data-open-pages
          href={adminAt(siteUrl, 'pages')}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex h-[30px] items-center rounded-[9px] border border-line bg-surface px-[11px] text-[11.5px] font-semibold text-ink transition-colors hover:border-line-strong ${ring}`}
        >
          {W.open}
          {/* the frame draws the words alone, so the new tab is said to a screen reader rather than drawn (C3b's way) */}
          <span className="sr-only"> {W.newTab}</span>
        </a>
      </div>
    </section>
  )
}

/** STORY 7.30 — B19 ON THE SITE CARD (Sites), as a native disclosure rather than B16's always-open card (routine call 6): B19 is
 *  700 wide with a sketch, and a done checklist need not fill every visit. Its summary is the short name and the progress; it is
 *  OPEN while any row is unticked at the page's read and closed once every one is — a tick made here moves the progress at once
 *  (the review, 2026-12-01) and leaves the disclosure as the user has it. */
export function BindingDisclosure({ binding, siteUrl }: { binding: Binding; siteUrl: string }) {
  const [ticks, setTicks] = useState<Readonly<Record<string, boolean>>>(() => Object.fromEntries(binding.rows.map((r) => [r.file, r.done])))
  const [open] = useState(() => binding.rows.some((r) => !r.done))
  const done = Object.values(ticks).filter(Boolean).length
  return (
    <details data-template-checklist open={open} className="group flex flex-col gap-[10px]">
      <summary className={`flex cursor-pointer list-none items-center gap-2 rounded-sm text-[13px] font-semibold text-ink [&::-webkit-details-marker]:hidden ${ring}`}>
        <ChevronDown size={12} aria-hidden className="shrink-0 -rotate-90 text-ink-soft transition-transform group-open:rotate-0" />
        {W.name}
        <span className="font-normal text-ink-soft">· {W.progress(done, binding.rows.length)}</span>
      </summary>
      <div className="mt-[10px]">
        <BindingChecklist binding={binding} siteUrl={siteUrl} heading="h3" onMarked={(file, to) => setTicks((was) => ({ ...was, [file]: to }))} />
      </div>
    </details>
  )
}

/** B19's right-hand panel: a small, honest sketch of Ghost's page settings with the Template dropdown open — one picture to a
 *  screen reader, named by what it shows */
function Sketch({ options, chosen }: { options: readonly string[]; chosen: string }) {
  return (
    <div className="flex w-[272px] max-w-full shrink-0 flex-col gap-2">
      <span aria-hidden className="text-[11px] font-semibold tracking-[0.04em] text-ink-soft">{W.sketchHeading}</span>
      <div role="img" aria-label={W.sketchSaid(options, chosen)} className="overflow-hidden rounded-thumb border border-line bg-paper-raised">
        <div className="flex h-7 items-center gap-[6px] border-b border-line bg-line-soft px-[10px]">
          <span className="size-[6px] rounded-full bg-line-strong" />
          <span className="text-[10.5px] text-ink-soft-aa">{W.sketchBar}</span>
        </div>
        <div className="flex flex-col gap-[10px] p-[11px]">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-ink-soft-aa">{W.sketchField}</span>
            <div className="flex h-7 items-center gap-[6px] rounded-[6px] border border-line-strong bg-surface px-2">
              <span className="flex-1 text-[10.5px] text-ink">{chosen}</span>
              <ChevronUp size={10} strokeWidth={2.2} className="shrink-0 text-ink-soft-aa" />
            </div>
            <div className="flex flex-col overflow-hidden rounded-[6px] border border-line bg-surface py-[3px] shadow-sketch-menu">
              {options.map((o) => (
                <div key={o} className={`flex h-[26px] items-center gap-[6px] px-2 ${o === chosen ? 'bg-line-soft' : ''}`}>
                  {o === chosen ? <Check size={9} strokeWidth={3} className="shrink-0 text-ink" /> : <span className="w-[9px] shrink-0" />}
                  <span className={`text-[10.5px] text-ink ${o === chosen ? 'font-semibold' : 'font-normal'}`}>{o}</span>
                </div>
              ))}
            </div>
          </div>
          <span className="text-[10px] leading-[1.45] text-ink-soft-aa">{W.sketchNote}</span>
        </div>
      </div>
    </div>
  )
}
