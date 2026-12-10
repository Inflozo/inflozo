'use client'

/* STORY 9.1a — P0·4's member-aware action card (`P0-4 Member Action Editor.dc.html`), mounted under its Actions toggle and
   never redrawn: one action, three audiences. The tab row switches which state is EDITED, never what the canvas shows —
   the canvas follows the top bar's View as, and a tab edited while the canvas shows another visitor carries P0·4's dot ("editing
   a state the canvas isn't showing marks the tab with a dot until viewed") — View as's own coral dot and word (R-169). Each state carries Show (a switch), Label (plain text: the P0·1 toolbar never
   appears on an action label) and Link (the Link Picker, Portal actions first). Collapsed, the card summarises the three
   states in three lines, a hidden one in placeholder grey. Every per-audience action renders on the server
   (`data-members`), so nothing here reaches a visitor's browser to swap.

   The two notes are the card's, not a one-time tip (P0·4, Part A·A9): an ask does not render where the site refuses it, and
   Portal needs JavaScript. Members switched off in Ghost: the card collapses to one Label + Link with its sentence. */

import { useId, useState } from 'react'
import type { ActionModel, PropRow } from '@inflozo/section-runtime'
import { PORTAL_ACTIONS } from '@inflozo/library'
import { ReadOnly, ring } from '@/components/kit/greyed'
import { HelperCaption } from '@/components/kit/labels'
import { Toggle } from '@/components/kit/toggle'
import { ChevronDown, InfoCircle } from '@/components/kit/icons'
import { TextInput } from '@/components/kit/input'
import { LinkPicker, type LinkResources } from './link-picker'
import { NOT_VIEWED, type Visitor } from '@/lib/view-as'

type Audience = keyof ActionModel['states']
const TABS: readonly { value: Audience; label: string; state: string }[] = [
  { value: 'anonymous', label: 'Logged out', state: 'Logged out' },
  { value: 'free', label: 'Free', state: 'Free member' },
  { value: 'paid', label: 'Paid', state: 'Paid member' },
]

/** "Upgrade" → account/plans, as the collapsed card reads a state: its words and its destination in Portal's own name */
const destination = (link: unknown): string => {
  const r = typeof link === 'object' && link !== null ? (link as { portal?: unknown; href?: unknown; search?: unknown }) : { href: link }
  if (typeof r.portal === 'string') return Object.hasOwn(PORTAL_ACTIONS, r.portal) ? r.portal : ''
  if (r.search === true) return 'Ghost search'
  return typeof r.href === 'string' ? r.href : ''
}

export type MemberActionProps = {
  id: string
  action: ActionModel
  /** the Link Picker's resources, and the two writes a Label and a Link make */
  links: LinkResources
  onLabel: (prop: PropRow, words: string) => void
  onLink: (prop: PropRow, link: Parameters<Parameters<typeof LinkPicker>[0]['onChange']>[0]) => void
  /** the catalog's words, for a label still at its start (S6) */
  wordsOf: (prop: PropRow) => string
  onShow: (prop: PropRow, on: boolean) => void
  /** Members switched off in the connected Ghost: one Label + Link, and why */
  membersOff?: boolean
  readOnly?: boolean
  /** the visitor the canvas previews (View as); absent, no tab is marked */
  viewing?: Visitor
}

export function MemberAction({ id, action, links, onLabel, onLink, wordsOf, onShow, membersOff = false, readOnly = false, viewing }: MemberActionProps) {
  const base = useId()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Audience>('anonymous')
  const state = action.states[tab]
  const shown = (p: PropRow) => (typeof p.value === 'boolean' ? p.value : p.def.default !== false)
  /** P0-4's Label — plain text, never the P0·1 toolbar — showing the catalog's words while the label is at its start */
  const labelField = (p: PropRow, at: string) => (
    <TextInput id={`${at}-label`} label="Label" value={typeof p.value === 'string' ? p.value : ''} placeholder={wordsOf(p)} maxLength={p.def.maxChars} onChange={(e) => onLabel(p, e.target.value)} />
  )
  /** P0-4's Link — the one Link Picker, Portal actions first */
  const linkField = (p: PropRow, at: string) => <LinkPicker id={`${at}-link`} label="Link" value={p.value} resources={links} onChange={(link) => onLink(p, link)} />
  const summary = (au: Audience) => {
    const s = action.states[au]
    return shown(s.show) ? `“${wordsOf(s.label)}” → ${destination(s.link.value)}` : 'Hidden'
  }
  const audienceWords = (au: Audience) => TABS.find((t) => t.value === au)?.state ?? au
  return (
    <div className={`flex flex-col rounded-[10px] border bg-surface ${open ? 'border-coral shadow-[0_0_0_3px_var(--color-coral-tint)]' : 'border-line'}`} data-member-action={action.name}>
      {/* P0-4's head: the action's slot on the left, the MEMBER-AWARE tag on the right, the whole row the fold's button */}
      <button
        type="button"
        id={`${id}-edit`}
        aria-expanded={open}
        aria-controls={`${base}-body`}
        onClick={() => setOpen(!open)}
        className={`flex items-center justify-between gap-2 px-[13px] py-[10px] text-left ${open ? 'border-b border-line' : ''} rounded-[10px] ${ring}`}
      >
        <span className="text-[13px] font-semibold text-ink">{action.title}</span>
        <span className="flex items-center gap-[6px]">
          <span className="font-mono text-[10.5px] tracking-[0.04em] text-ink-soft">MEMBER-AWARE</span>
          <ChevronDown size={13} className={`text-ink-soft ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      <div id={`${base}-body`} className="flex flex-col gap-3 px-[13px] pb-[12px] pt-[10px]">
        {membersOff ? (
          <>
            <HelperCaption>Members are switched off in Ghost, so this button is hidden on your site. What you set here shows again once members are switched on.</HelperCaption>
            {open ? <ReadOnly on={readOnly}>{labelField(action.states.anonymous.label, `${id}-anonymous`)}{linkField(action.states.anonymous.link, `${id}-anonymous`)}</ReadOnly> : null}
          </>
        ) : !open ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-[2px] text-[12px]">
            {TABS.map((t) => (
              <div key={t.value} className="contents">
                <dt className="text-ink-soft">{t.label}</dt>
                <dd className={`m-0 truncate text-right ${shown(action.states[t.value].show) ? 'text-ink' : 'text-ink-faint'}`}>{summary(t.value)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <>
            <div role="tablist" aria-label={`${action.title}: who you are editing for`} className="flex rounded-pill bg-paper-sunk p-[3px]">
              {TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  id={`${base}-tab-${t.value}`}
                  aria-selected={tab === t.value}
                  aria-controls={`${base}-panel`}
                  tabIndex={tab === t.value ? 0 : -1}
                  onClick={() => setTab(t.value)}
                  onKeyDown={(e) => {
                    const at = TABS.findIndex((x) => x.value === tab)
                    const to = e.key === 'ArrowRight' ? TABS[(at + 1) % TABS.length] : e.key === 'ArrowLeft' ? TABS[(at + TABS.length - 1) % TABS.length] : undefined
                    if (to === undefined) return
                    e.preventDefault()
                    setTab(to.value)
                    document.getElementById(`${base}-tab-${to.value}`)?.focus()
                  }}
                  className={`inline-flex flex-1 items-center justify-center gap-[5px] whitespace-nowrap rounded-pill px-2 py-[5px] text-[12px] ${tab === t.value ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-ink-soft'} ${ring}`}
                >
                  {t.label}
                  {tab === t.value && viewing !== undefined && viewing !== t.value ? (
                    <>
                      {/* View as's dot (R-169): its word is the dot's hover title and the tab's `sr-only` text */}
                      <span aria-hidden data-not-viewed title={NOT_VIEWED} className="size-2 shrink-0 rounded-full bg-coral-deep" />
                      <span className="sr-only">{NOT_VIEWED}</span>
                    </>
                  ) : null}
                </button>
              ))}
            </div>
            <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${tab}`} className="flex flex-col gap-3">
              <h4 className="sr-only">{audienceWords(tab)} state</h4>
              {/* R-192: the fold and the tabs are views and stay live while reading along; what edits is disabled */}
              <ReadOnly on={readOnly}>
                <Toggle id={`${id}-${tab}-show`} label={state.show.label} checked={shown(state.show)} onToggle={(on) => { if (!readOnly) onShow(state.show, on) }} />
                {labelField(state.label, `${id}-${tab}`)}
                {linkField(state.link, `${id}-${tab}`)}
              </ReadOnly>
            </div>
          </>
        )}
        {/* P0-4's note box, and the A9 card notes: part of the card, never a one-time tip */}
        <p className="m-0 flex items-start gap-2 rounded-sm bg-paper-sunk p-[9px_10px] text-[11.5px] leading-[1.5] text-ink-soft">
          <InfoCircle size={13} className="mt-px shrink-0" />
          <span>Decided on the server, per reader. Use <strong className="font-semibold text-ink">View as</strong> in the top bar to preview each state.</span>
        </p>
        <HelperCaption>This button does not render when the connected site has self-signup switched off, or has no payment provider connected for a paid ask.</HelperCaption>
        <HelperCaption>It opens Ghost&apos;s Portal. With JavaScript off, nothing happens.</HelperCaption>
      </div>
    </div>
  )
}
