'use client'

import Link from 'next/link'
import { Fragment, memo, Profiler, useId, useRef, useState, type ReactNode } from 'react'
import {
  boundControl, darkOverridesInForce, editText, GROUP_LABELS, propSettingOf, resetChanges, resetControl, resetSection, setContent, setControl,
  setData, SETTING_WORDS, settingOf, sidebar,
} from '@inflozo/section-runtime'
import type { ControlEntry, ControlRow, ControlState, DataControl, DataRow, MemberState, Mode, PropRow, PropValue, SidebarGroupModel } from '@inflozo/section-runtime'
import { CATALOG, orbitWeekly, placeholdersOffered } from '@inflozo/library'
import { Accordion } from '@/components/kit/accordion'
import { Button } from '@/components/kit/button'
import { closeOnBackdrop, openOnCancel, sheet, title } from '@/components/kit/dialog'
import { greyedProps, ReadOnly, ring, type Greyed } from '@/components/kit/greyed'
import { ExternalLink, Image, InfoCircle, Undo } from '@/components/kit/icons'
import { TextInput } from '@/components/kit/input'
import { HelperCaption } from '@/components/kit/labels'
import { MoonBadge } from '@/components/kit/moon-badge'
import { Segmented } from '@/components/kit/segmented'
import { Select } from '@/components/kit/select'
import { Stepper } from '@/components/kit/stepper'
import { SwatchRow } from '@/components/kit/swatch-row'
import { Toggle } from '@/components/kit/toggle'
import { IconPicker } from './icon-picker'
import { ImagePicker, type ImageSource } from './image-picker'
import { ItemList } from './item-list'
import { DataGroup, type DataLists } from './data-group'
import { LinkPicker, type LinkResources } from './link-picker'
import { MemberAction } from './member-action'
import { NavChildren, type NavItem } from './nav-children'
import { PlaceholderMenu } from './placeholder-menu'
import { RichField } from './rich-field'
import { limitSentence } from '@/lib/inline'
import { counted } from '@/lib/renders'
import { LATER_PAGES, PREVIEW_PAGE, type Page } from '@/lib/page-two'
import { PREVIEWING, type Visitor } from '@/lib/view-as'
import { SOURCE_WORDS } from '@/lib/preview-subject'
import { lockable, locked, THEME_WORDS, unlocked } from '@/lib/theme-settings'

/* THE CONTROLS PANEL — what Epic 5 mounts beside its canvas (Story 4.5).

   It draws `sidebar()`'s model and nothing else: every row, value, grey, moon and "changed" flag is the
   engine's, from the one declaration both emitters read (FR-F7), so the panel cannot offer what a render
   would not stamp. Every edit goes through the engine too, and the NEXT STATE is handed up with its kind:
   `control` changes only the section root's attributes, `content` needs a re-render. A refused edit
   comes back as the engine's sentence and changes nothing.

   Built from the Kit (R-74): the accordions (`Editor Sidebar Kit.dc.html:44`), and nothing else. WHERE A RULING
   OVERRIDES A FRAME: every control sits in the accordion its role names — Section Settings, Content, Layout, Style,
   Data, in that order — and S4c's pinned Quick Controls card is gone (R-113, the owner's test of Story 4.10); a
   group's absent note sits after its own rows and before its universal controls (P0-0: where the control would
   have been), so the trio closes Style; a changed control carries a reset beside its label — the Kit's Undo glyph,
   named "Reset <label>" (Story 4.5's owner finding 1) — and "Reset this design" at the panel foot carries the same
   glyph and asks first (R-115): S14c's confirm, in the app's one dialog vocabulary (`kit/dialog.ts`), naming the
   count and the changed rows, with the fear answered in the second sentence and focus on Cancel. Nothing changed,
   it says so under the button instead — R-12's rule for a control at its floor, which stays live and explains
   itself. The moon badge carries its words as its NAME and its hover title, never printed beside it (R-136).

   R-124 (owner, 2026-09-18, Story 5.4's Q1) ADDS ONE ROW THE ENGINE DOES NOT DECLARE: "who can see this section" is
   the FIRST ROW of Section Settings and Layers draws nothing about it — where `A4-13 Latest Post.dc.html`:256 and
   `A22-1 Inline Row.dc.html`:69 both draw it, and where R-113 already filed it. It is NOT a design control: the value
   lives on the INSTANCE (`memberVisibility`) and reaches both emitters as `RenderInput.visibility`, and a declared
   control would stamp a second, inert copy of it on the root through `stampControls` (DW-186). So it is drawn here,
   above `sidebar()`'s own rows, and Section Settings is drawn for it alone where a design declares nothing else for
   that group. A NAMED SELECT, not a pill row: run over these four values R-114's own rule refuses them ("Logged out"
   is 66px against a 58.3px pill), which is why `A22-1`'s drawn select wins over `A4-13`'s pre-R-114 pills.

   STORY 5.6 THREADS THE MODE THROUGH, AND CHANGES NOTHING IT DRAWS. `mode` is handed to `sidebar()`, `setControl`
   and `resetControl`, so in dark the value MARKED is the value in force in dark, a mode-scoped control's change
   lands in `darkOverrides` and its reset empties the same map — all three decided in the engine, which is the one
   place that knows what a mode means (`storedFor`). The panel's own dark-mode job is ONE ROW: R-133's "Clear dark
   overrides" directly under "Reset this design", in the same shape, ALWAYS PRESENT, saying there is nothing to clear
   when there is nothing rather than asking (R-12). The CONFIRM is not here — it lives in `editor.tsx`, because the
   Layers `⋯` menu opens the same one, exactly as Delete's and Hide's two paths already share one.

   STORY 5.16 — D5d's "Preview page" row (`D5 Canvas Markers and Template Switcher.dc.html:429`), drawn only on the
   canvas's main feed while its page has a page 2 (R-176), between the groups and the foot: the groups start closed
   (R-113), so a row inside one would be hidden behind a press. It is the Kit's segmented control in its inline layout,
   and its choice is A CANVAS STATE, NEVER AN EDIT — a plain callback, like `onClearDark`'s, so nothing reaches the
   engine, the journal or `⌘Z`. With no `page` there is no row. */

export type Edit = 'control' | 'content'

/** STORY 7.10 — what this section has handed to Ghost, and the way to hand more (Story 7.9's Question 5, option 3): its
 *  promoted controls by name and props by path, each with its setting's key; the Theme settings address that opens on one
 *  of its controls or props; and whether the project is at its cap. Absent (`/controls`, `/pilots`), no row carries
 *  either. */
export type Promotion = {
  bound: { readonly controls: Readonly<Record<string, string>>; readonly props: Readonly<Record<string, string>> }
  href: (kind: 'control' | 'prop', name: string) => string
  full: boolean
  /** the review (2026-10-10): whether Theme settings offers this section at all — a visible instance of a stored doc
   *  (`placedControls`' rule). Where it does not (hidden, or on an untouched canvas) no ↗ is drawn, because the form would
   *  open on another row; a promoted one's tag still reads. */
  offer: boolean
}

/** "In Ghost" — D6a's "from Ghost" chip (`D6 Theme Settings Completed.dc.html:87`), the mono words beside the label, its
 *  title saying who changes it and what the canvas still decides (R-74: no frame draws it; extrapolated from the chip). */
export const InGhost = ({ settingKey }: { settingKey: string }) => (
  <>
    <span data-in-ghost={settingKey} title={THEME_WORDS.inGhostTitle(settingKey)} className="shrink-0 font-mono text-[10.5px] leading-none text-ink-soft-aa">
      {THEME_WORDS.inGhost}
    </span>
    {/* a `title` reaches no screen reader, keyboard or finger, so its sentence is read beside the tag too (the review) */}
    <span className="sr-only">{THEME_WORDS.inGhostTitle(settingKey)}</span>
  </>
)

/**
 * The promote action beside a promotable row's label — the Kit's in-row icon button (the reset arrow's 20px shape, Editor
 * Sidebar Kit's icon buttons and ink tooltips, extrapolated, R-74) holding the ↗ (`ExternalLink`), named and titled
 * "Let your site's owner change {name} in Ghost" — or, once promoted, the "In Ghost" tag in its place.
 *
 * A LINK, AND THEREFORE NEVER A LINK WHEN IT MUST NOT GO: a disabled fieldset disables no `<a>` (7.9's `<summary>` lesson),
 * so a session reading along (R-192) and a project at its cap get the same shape as a button — greyed, going nowhere, the
 * cap's sentence as its reason.
 */
export function PromoteAside({ id, label, settingKey, href, full, readOnly }: {
  id: string
  label: string
  settingKey: string | undefined
  href: string
  full: boolean
  readOnly: boolean
}) {
  if (settingKey !== undefined) return <InGhost settingKey={settingKey} />
  const name = THEME_WORDS.promoteAction(label)
  const shape = `-my-1 inline-flex size-5 shrink-0 items-center justify-center rounded-sm ${ring}`
  if (readOnly || full) {
    const greyed: Greyed | undefined = full ? { reason: SETTING_WORDS.cap } : undefined
    return (
      <>
        {/* disabled while reading along, as the panel's fieldset would — the Style Pack card sits in none */}
        <button type="button" data-promote="" aria-label={name} title={greyed?.reason ?? name} disabled={readOnly || undefined} {...greyedProps(`${id}-promote`, greyed)} className={`${shape} cursor-not-allowed text-ink-faint`}>
          <ExternalLink size={12} />
        </button>
        {greyed === undefined ? null : <span id={`${id}-promote-reason`} className="sr-only">{greyed.reason}</span>}
      </>
    )
  }
  return (
    <Link href={href} data-promote="" aria-label={name} title={name} className={`${shape} text-ink-soft hover:bg-paper-sunk hover:text-ink`}>
      <ExternalLink size={12} />
    </Link>
  )
}

/** Story 5.16 — D5d's row: the page the canvas shows, and where to send a choice. */
export type PageRow = { value: Page; onChange: (to: Page) => void }

/** R-124's row: the instance's own audience, the visitor the canvas previews, and where to send a change.
 *  Absent — the whole prop left out — for a section whose category carries no Member visibility row (DW-185: the
 *  control register decides, not the PRD's list, while the two disagree). */
export type VisibilityRow = {
  value: MemberState
  /** the visitor the canvas is drawing for — View as's, since Story 5.14 — so the control can say why the section is
   *  not there (R-168: left out of the page, and the panel says for whom) */
  previews: Visitor
  onChange: (value: MemberState) => void
}

export type SidebarProps = {
  entry: ControlEntry
  state: ControlState
  onChange: (next: ControlState, kind: Edit) => void
  visibility?: VisibilityRow
  /** Background role's colours, by role, FOR EACH MODE — the site's own (the reviews hand it the reference tokens).
   *  DW-198 (Story 5.24e): the panel picks the mode's own, so the dots are the colours the canvas paints in the mode
   *  showing; a caller handing one mode's map drew light dots over a dark canvas and could not tell */
  swatches: Readonly<Record<Mode, Readonly<Record<string, string>>>>
  /** the site's time zone name, printed under a date (the value itself is never converted) */
  timezone: string
  links: LinkResources
  /** Story 8.2 — the Image Picker's library. Absent (`/pilots`, whose designs take no image before Story 9.1a), no image field. */
  images?: ImageSource
  /** each Ghost-sourced query's rows as the canvas shows them — Story 5.19: a hand-picked list's picks are read against
   *  them, so a pick the source in force does not hold says so on its row */
  sourceRows: Readonly<Record<string, readonly unknown[]>>
  /** Story 5.19 — what P0·5's tag, writer and post pickers search: the source in force's own rows. The sample's where no
   *  site shows — `/controls` and `/pilots` hand none and get it. */
  lists?: DataLists
  /** Story 5.6 — the mode the canvas is SHOWING. Every resolution, write and reset below is scoped to it. DW-198 (Story
   *  5.24e): REQUIRED, so a caller that forgets it is a compile error — `/pilots` forgot it, and a change made there while
   *  previewing dark was written as a light value instead of the dark override the editor writes */
  mode: Mode
  /** Story 5.6, R-133 — open the editor's ONE "Clear dark overrides" confirm for this section. The row is drawn only
   *  where there is a doc to clear, so `/controls` and `/pilots` (in-memory state, no instance) draw none. */
  onClearDark?: () => boolean | void
  /** Story 5.16 — D5d's "Preview page" row, on the main feed of a page that has a page 2. Absent, no row. */
  page?: PageRow
  /** Story 5.16a — WHERE THE PANEL IS, which is the whole of what R-186 and R-187 need to know before a field
   *  offers `{page_number}`: the page the canvas is showing, and whether this section is the site's (a header or
   *  footer, compiled into `default.hbs`). The page is threaded from `paint()`'s own `now.page` rather than
   *  derived a second way — the panel is keyed ACROSS the switch (`acrossPages`), so it must be told. Left out
   *  — `/pilots` and `/controls`, which have no pages — nothing offers a page number, which is page 1's answer. */
  shownPage?: Page
  siteWide?: boolean
  /** Story 5.17 — a session reading along (FR-D18): every control is disabled, and the group headers still open so
   *  what is set can be read (R-192). */
  readOnly?: boolean
  /** Story 5.18 — THE NOTE, while the connected site's content shows: a list this section cannot fill says so (P0:488-490
   *  puts the zero note in the panel, not on the canvas, and no frame draws the rest), and R-194's **Preview with sample
   *  content** sits beside it — the pill's own Sample content row, a second door. Absent, no note. */
  note?: { words: string; onSample: () => void }
  /** Story 7.9 (DW-254) — Theme settings' address, for D5c's link under the main feed's greyed Count. Absent (the keyboard
   *  harness, `/controls`, `/pilots`), no link. */
  settingsHref?: string
  /** Story 7.16c — Routes & Templates' address, for the same link under a main feed its route's own `limit:` sizes. Absent, no link. */
  routesHref?: string
  /** Story 7.10 — the promote action and the "In Ghost" tag, by row. Absent, neither. */
  promotion?: Promotion
  /** STORY 9.1a — false on a Light-only project: a control offered only where both modes ship (the visitor's Dark mode switch)
   *  is absent, not greyed. Omitted, both modes ship */
  bothModes?: boolean
  /** STORY 9.1a — Ghost's primary navigation as the site holds it, for a header's drop-downs (P0·3); the linked site's Ghost
   *  major, and where its navigation settings are in Ghost Admin */
  navItems?: readonly NavItem[]
  ghostMajor?: '5' | '6'
  /** S11a's chip for the linked site's Ghost ("Ghost 6.4"), which the panel names where the menu prints Ghost's flat list */
  ghostVersion?: string
  navAdminHref?: string
  /** STORY 9.1a (P0·4) — members switched off in the connected Ghost: each action card is one Label + Link, and says why */
  membersOff?: boolean
  /** STORY 9.1a (P0·4) — the visitor the canvas previews (View as), so an action card marks a tab the canvas is not showing.
   *  Absent (`/controls`, `/pilots`), no tab is marked */
  viewing?: Visitor
}

const slug = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '-')

/** The bundled sample's lists, for a panel handed none (`/controls`, `/pilots`): the pickers search the sample. */
const SAMPLE_LISTS: DataLists = { held: 'sample', tags: orbitWeekly.tags(), authors: orbitWeekly.authors(), posts: orbitWeekly.posts(), capped: null, listCapped: { tag: null, author: null } }

const textOf = (v: unknown) =>
  typeof v === 'string' ? v : typeof v === 'object' && v !== null && typeof (v as { text?: unknown }).text === 'string' ? (v as { text: string }).text : ''

function ControlField({
  id,
  row,
  swatches,
  onValue,
  onReset,
  promote = null,
}: {
  id: string
  row: ControlRow
  swatches: Readonly<Record<string, string>>
  onValue: (value: string) => void
  onReset: () => void
  /** Story 7.10 — the promote action or the "In Ghost" tag, beside the moon */
  promote?: ReactNode
}) {
  const greyed: Greyed | undefined = row.greyed === undefined ? undefined : row.value === null ? { reason: row.greyed, value: null } : { reason: row.greyed }
  const words = (v: string | null) => row.options.find((o) => o.value === v)?.label ?? ''
  const aside = (
    <>
      {/* R-136 (owner, 2026-09-19): THE MOON ALONE, and its words are its accessible name and its hover title.
          A row head holds the label, the value, this badge and the reset arrow, and the printed words pushed a long
          control label to wrap. UX-DR8 is met the way `DESIGN.md:534-536` provides for where the layout cannot hold
          a word — which two words beside a 12px chip in a 280px panel is. */}
      {/* Story 9.1a — a standing control's tag, where the frame draws it: straight after the label (A1-1's "ALL HEADERS") */}
      {row.standing !== undefined ? (
        <span data-standing className="shrink-0 rounded-[4px] border border-line px-1 font-mono text-[9px] leading-[normal] text-ink-soft">{row.standing}</span>
      ) : null}
      {row.moon ? <MoonBadge /> : null}
      {promote}
      {row.changed ? (
        <button
          type="button"
          aria-label={`Reset ${row.label}`}
          title={`Reset ${row.label}`}
          onClick={onReset}
          className={`-my-1 inline-flex size-5 items-center justify-center rounded-sm text-ink-soft hover:bg-paper-sunk hover:text-ink ${ring}`}
        >
          <Undo size={12} />
        </button>
      ) : null}
    </>
  )
  switch (row.type) {
    case 'stepper': {
      const at = row.options.findIndex((o) => o.value === row.value)
      const first = row.options[0]?.value
      const last = row.options[row.options.length - 1]?.value
      return (
        <Stepper
          id={id}
          label={row.label}
          value={row.value ?? ''}
          greyed={greyed}
          min={Number(first)}
          max={Number(last)}
          aside={aside}
          onStep={(step) => {
            const to = row.options[at + step]
            if (to) onValue(to.value)
          }}
        />
      )
    }
    case 'toggle':
      return <Toggle id={id} label={row.label} checked={row.value === 'on'} greyed={greyed} aside={aside} onToggle={(on) => onValue(on ? 'on' : 'off')} />
    case 'named-select':
      return (
        <Select
          id={id}
          label={row.label}
          value={words(row.value)}
          greyed={greyed}
          aside={aside}
          options={row.options.map((o) => ({ value: o.value, label: o.label, active: o.value === row.value }))}
          onSelect={onValue}
        />
      )
    case 'swatch-row':
      return (
        <SwatchRow
          id={id}
          label={row.label}
          active={row.value}
          greyed={greyed}
          aside={aside}
          onChange={onValue}
          swatches={row.options.map((o) => {
            const color = swatches[o.value]
            // a role with no colour of its own — Image — is drawn with the Kit's image glyph
            return { role: o.value, label: o.label, ...(color === undefined ? { glyph: <Image size={13} /> } : { color }), ...(o.greyed === undefined ? {} : { greyed: o.greyed }) }
          })}
        />
      )
    default:
      return <Segmented id={id} label={row.label} options={row.options} active={row.value} greyed={greyed} aside={aside} onChange={onValue} />
  }
}

/** P0-0's never-offered note: no row, one sentence where the control would have been. */
const Absent = ({ note }: { note: string }) => (
  <div className="flex items-start gap-2 rounded-sm bg-paper-sunk p-[9px_10px]">
    <InfoCircle size={13} className="mt-px shrink-0 text-ink-soft" />
    <span className="text-[11.5px] leading-[1.5] text-ink-soft">{note}</span>
  </div>
)

/** Story 9.1a — a group's rows with each labelled set's consecutive toggles gathered into one list, in the engine's order */
function inSets<R extends { kind: string }>(rows: readonly R[]): (R | R[])[] {
  const out: (R | R[])[] = []
  for (const r of rows) {
    const set = r.kind === 'control' ? (r as unknown as ControlRow).set : undefined
    const last = out[out.length - 1]
    if (set !== undefined && Array.isArray(last) && (last[0] as unknown as ControlRow).set === set) last.push(r)
    else out.push(set === undefined ? r : [r])
  }
  return out
}

/** "Per row, Meta and Tag" — the changed rows, in the panel's order. */
const inWords = (words: readonly string[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`

/** `A22 Newsletter - Spec.md`:291's four values, in its order, with its own words. */
const AUDIENCE: readonly { value: MemberState; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'anonymous', label: 'Logged out' },
  { value: 'free', label: 'Free members' },
  { value: 'paid', label: 'Paid members' },
]

// What the canvas is previewing, in words, is `lib/view-as.ts`'s `PREVIEWING` since Story 5.14: this caption and the
// live region that announces a View-as choice read ONE list.

/* STORY 5.23b — `memo`, AND COUNTED (R-208). The editor hands the panel values that keep their identity while unchanged —
   the section kept by value, every handler of fixed identity — so a hover, a move or another section's edit leaves it
   alone, and a change to THIS section redraws it in the render that commits it (FR-F4). React's `<Profiler>` inside
   counts its renders for the keyboard gate (`lib/renders.ts`). */
export const Sidebar = memo(function Sidebar({ entry: given, state, onChange, visibility, swatches, timezone, links, images, sourceRows, lists = SAMPLE_LISTS, mode, onClearDark, page, shownPage, siteWide, readOnly = false, note, settingsHref, routesHref, promotion, bothModes, navItems = [], ghostMajor, ghostVersion, navAdminHref, membersOff = false, viewing }: SidebarProps) {
  // Story 9.1a — the project's modes reach the engine through the entry, so the panel, its edits and its resets agree
  const entry: ControlEntry = bothModes === undefined ? given : { ...given, bothModes }
  const base = useId()
  const [open, setOpen] = useState<Readonly<Record<string, boolean>>>({})
  const [floor, setFloor] = useState<{ path: string; sentence: string } | null>(null)
  const [nothingToReset, setNothingToReset] = useState(false)
  const [nothingToClear, setNothingToClear] = useState(false)
  // the Text Field whose token chip was refused for not fitting whole: its hint says so until its next edit (review, 2026-09-18)
  const [refusedToken, setRefusedToken] = useState<string | null>(null)
  const confirm = useRef<HTMLDialogElement>(null)
  const model = sidebar(entry, state, mode)
  const changes = resetChanges(entry, state)
  /** R-133's count, and the engine's ONE definition of "carries an override" — the same one the moon reads */
  const overridden = darkOverridesInForce(entry, state)
  /** R-344 (Story 9.1a): a dark override this section only REMEMBERS for a design it has left — Clear removes it too */
  const remembered = Object.keys(state.darkOverrides ?? {}).length > 0 || Object.values(state.parkedControls ?? {}).some((r) => Object.keys(r.darkOverrides).length > 0)
  if (nothingToClear && (overridden.length > 0 || remembered)) setNothingToClear(false)
  // a change from anywhere — an edit, the canvas, an undo, one landing before the next frame — takes the line with it
  // for good, so undoing back to nothing changed never announces it again unasked
  if (nothingToReset && changes.length > 0) setNothingToReset(false)
  // a stored dark override is not reset (FR-F4), so both sentences say it stays rather than let "default" imply it goes
  const darkKept = model.groups.some((g) => g.rows.some((r) => r.kind === 'control' && r.moon))

  /** Every edit ends here: a refusal is the engine's sentence and changes nothing; anything else is the
   *  next state, and it clears the floor sentence and the nothing-to-reset line (P0-3: "it clears on the next edit"). */
  const commit = (next: ControlState | string, kind: Edit): string | null => {
    if (typeof next === 'string') return next
    setFloor(null)
    setNothingToReset(false)
    onChange(next, kind)
    return null
  }

  /** Story 7.10 — a design's own switch or choice that Ghost can hold (`settingOf` decides; a universal never) carries the
   *  action, or its tag once promoted */
  const promoteControl = (row: ControlRow, id: string): ReactNode => {
    if (promotion === undefined) return null
    const def = entry.controlSchema.find((c) => c.name === row.name)
    // Story 9.1a (DW-416) — a setting stored against a control the design's map renamed is this row's too
    const migrations = (given as { migrations?: Parameters<typeof boundControl>[1] }).migrations
    const key = promotion.bound.controls[row.name] ?? Object.entries(promotion.bound.controls).find(([stored]) => stored !== row.name && boundControl(stored, migrations) === row.name)?.[1]
    if (key === undefined && (!promotion.offer || row.universal || def === undefined || settingOf(def, def.default) === null)) return null
    return <PromoteAside id={id} label={row.label} settingKey={key} href={promotion.href('control', row.name)} full={promotion.full} readOnly={readOnly} />
  }
  // R-192: the row guards itself — a P0·4 card's fold and audience tabs are views and stay live while reading along; its card
  // disables its own editing parts (`MemberAction`'s `readOnly`)
  const control = (row: ControlRow) => (
    <div key={`control-${row.name}`} className="flex flex-col gap-2">
      <ReadOnly on={readOnly}>
      <ControlField
        // a kind in every id: A22's Blurb setting and its Blurb text field share one name, and now one accordion
        id={`${base}-control-${row.name}`}
        row={row}
        swatches={swatches[mode]}
        onValue={(value) => commit(setControl(entry, state, row.name, value, mode), 'control')}
        onReset={() => commit(resetControl(entry, state, row.name, mode), 'control')}
        promote={promoteControl(row, `${base}-control-${row.name}`)}
      />
      {/* Story 9.1a — a stepper's cap, with its reason (Part A·A5) — under the greyed reason too, as A1-1's panel draws the two —
          and a row's own note (Search's) */}
      {row.cap !== undefined ? <HelperCaption>{row.cap}</HelperCaption> : null}
      {/* a word between ** is the frame's bold (the Dark mode toggle's "Site colour scheme **Auto** — …") */}
      {row.note !== undefined ? <HelperCaption>{row.note.split('**').map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part))}</HelperCaption> : null}
      </ReadOnly>
      {/* Story 9.1a — P0·4's card, opened by its Actions toggle; off, the slot renders nothing and the card's record is kept */}
      {row.action !== undefined && row.value === 'on' ? (
        <MemberAction
          id={`${base}-action-${row.name}`}
          action={row.action}
          membersOff={membersOff}
          readOnly={readOnly}
          {...(viewing === undefined ? {} : { viewing })}
          wordsOf={(p) => textOf(p.value) || (p.def.catalog === undefined ? '' : CATALOG.keys[p.def.catalog]?.en ?? '')}
          onShow={(p, on) => commit(setContent(entry, state, p.path, on), 'content')}
          links={links}
          onLabel={(p, words) => commit(setContent(entry, state, p.path, editText(p.value as PropValue, words)), 'content')}
          onLink={(p, link) => commit(setContent(entry, state, p.path, link), 'content')}
        />
      ) : null}
    </div>
  )

  /** One content editor, by the prop's type. Items reuse it, so an item edits the way the section does.
   *
   *  R-185 — ONE PLACE DECIDES THE `{}` BUTTON, for both kinds of text field: `placeholdersOffered` is the
   *  library's single answer to "which placeholders does this field offer, HERE", so R-186's page-2 rule and
   *  R-187's site-wide rule have one implementation rather than one per field kind. A field with nothing to
   *  offer gets no button at all, which is every field on page 1 but the Newsletter's, every field of the
   *  header and footer on every page, and every field that is not typed into. */
  const field = (prop: PropRow, value: unknown, onValue: (value: unknown) => void, id: string, aside: ReactNode = null): ReactNode => {
    const placeholders = placeholdersOffered(prop.def, { page: shownPage, siteWide })
    switch (prop.type) {
      case 'richtext':
        // Story 5.3: the same value the canvas edits, with the same marks and the same toolbar — and, while a Ghost setting
        // holds it (Story 7.10), P0-1's plain-text lock: the caller hands the locked copy, so no toolbar and no mark key
        return <RichField key={id} id={id} label={prop.label} def={prop.def} value={value} onValue={onValue} links={links} placeholders={placeholders} readOnly={readOnly} aside={aside} />
      case 'date':
        return (
          <div key={id} className="flex flex-col gap-[5px]">
            <TextInput id={id} label={prop.label} type="date" value={typeof value === 'string' ? value : ''} onChange={(e) => onValue(e.target.value)} />
            <HelperCaption>Site time zone: {timezone}</HelperCaption>
          </div>
        )
      case 'image':
        return images === undefined ? null : <ImagePicker key={id} id={id} label={prop.label} value={value} source={images} onChange={onValue} aside={aside} />
      case 'url':
        return <LinkPicker key={id} id={id} label={prop.label} value={value} resources={links} onChange={onValue} />
      case 'icon':
        return <IconPicker key={id} id={id} label={prop.label} value={value} onChange={onValue} />
      default: {
        // a Text Field is one line, and its limit is the input's own — at the limit its hint says why, so the refusal is
        // never silent (Story 5.3)
        const text = textOf(value)
        const max = prop.def.maxChars
        // R-185's Insert keeps the insert-at-selection P0-1's withdrawn chip row carried: an <input> REMEMBERS its selection
        // across the focus the menu takes, so the token still lands where the cursor was rather than at the end
        const insert = (token: string) => {
          const input = document.getElementById(id) as HTMLInputElement | null
          const [start, end] = [input?.selectionStart ?? text.length, input?.selectionEnd ?? text.length]
          const next = text.slice(0, start) + token + text.slice(end)
          // whole or nothing, and never silent: a cut token prints literally (R-27)
          if (max !== undefined && next.length > max) return setRefusedToken(id)
          setRefusedToken(null)
          onValue(editText(value as PropValue, next))
          requestAnimationFrame(() => input?.setSelectionRange(start + token.length, start + token.length))
        }
        return (
          <TextInput
            key={id}
            id={id}
            label={prop.label}
            value={text}
            maxLength={max}
            aside={<><PlaceholderMenu id={id} label={prop.label} offered={placeholders} onInsert={insert} />{aside}</>}
            hint={max !== undefined && (text.length >= max || refusedToken === id) ? limitSentence(prop.label, max) : null}
            onChange={(e) => {
              setRefusedToken(null)
              onValue(editText(value as PropValue, e.target.value))
            }}
          />
        )
      }
    }
  }

  const content = (row: PropRow) => {
    const id = `${base}-prop-${slug(row.path)}`
    if (row.list !== undefined) {
      return (
        <ItemList
          key={`prop-${row.path}`}
          id={id}
          row={row}
          entry={entry}
          state={state}
          commit={(next) => commit(next, 'content')}
          floor={floor?.path === row.path ? floor.sentence : null}
          onFloor={(sentence) => setFloor({ path: row.path, sentence })}
          field={field}
          readOnly={readOnly}
        />
      )
    }
    // Story 7.10 — a text, a rich text or a picture Ghost can hold carries the action, or its tag once promoted; a bound
    // rich text is drawn and edited as P0-1's lock (a copy — the doc keeps its marks), and the lock never reaches the doc
    const key = promotion?.bound.props[row.path]
    const offered = promotion !== undefined && (key !== undefined || (promotion.offer && propSettingOf(row.def, row.value) !== null))
    const aside = offered ? <PromoteAside id={id} label={row.label} settingKey={key} href={promotion.href('prop', row.path)} full={promotion.full} readOnly={readOnly} /> : null
    const lock = key !== undefined && lockable(row.def)
    const own = field(row, lock ? locked(row.value as PropValue) : row.value, (value) => commit(setContent(entry, state, row.path, lock ? unlocked(value) : value), 'content'), id, aside)
    // Story 9.1a's review — an image's dark-ground partner (A1's `logo` → `logoLight`, "Logo on dark") is in no markup, so no
    // row of its own reaches the panel; it is drawn beside its image's, the one place a customer can set it
    const dark = row.def.type === 'image' && row.def.dark !== undefined ? entry.contentSchema[row.def.dark] : undefined
    if (dark === undefined || row.def.dark === undefined) return own
    const partner: PropRow = { kind: 'prop', path: row.def.dark, label: dark.label, type: dark.type, def: dark, value: state.content?.[row.def.dark] }
    return (
      <Fragment key={`prop-${row.path}`}>
        {own}
        {field(partner, partner.value, (value) => commit(setContent(entry, state, partner.path, value), 'content'), `${base}-prop-${slug(partner.path)}`)}
      </Fragment>
    )
  }

  /* STORY 5.19 — P0·5's body, ONE group per query: Source, the tag or writer or picked list, Count and Order. A gesture
     may set two values (By tag with its starting tag) and is still one change — applied in order, committed once. */
  const data = (rows: readonly DataRow[]) => {
    const keys = [...new Set(rows.map((r) => r.key))]
    return keys.map((key) => {
      const stored = state.data?.[key]
      return (
        <DataGroup
          key={key}
          id={`${base}-data-${slug(key)}`}
          rows={rows.filter((r) => r.key === key)}
          stored={typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? (stored as Readonly<Record<string, unknown>>) : {}}
          lists={lists}
          shown={sourceRows[key]}
          design={entry.name ?? 'This design'}
          settingsHref={settingsHref}
          routesHref={routesHref}
          onData={(changes: readonly (readonly [DataControl, unknown])[]) => {
            let next: ControlState | string = state
            for (const [control, value] of changes) if (typeof next !== 'string') next = setData(entry, next, key, control, value)
            return commit(next, 'content')
          }}
        />
      )
    })
  }

  /* R-124's row, drawn where every drawing puts it: the head of Section Settings. `A4-13`'s own hint is the first
     line; the second appears only when the chosen audience is not the one the canvas previews, so the section's
     absence from the canvas is never silent. */
  const audience = visibility === undefined ? null : (
    <div key="member-visibility" className="flex flex-col gap-[5px]">
      <Select
        id={`${base}-member-visibility`}
        label="Member visibility"
        value={AUDIENCE.find((o) => o.value === visibility.value)?.label ?? 'Everyone'}
        options={AUDIENCE.map((o) => ({ value: o.value, label: o.label, active: o.value === visibility.value }))}
        onSelect={(value) => visibility.onChange(value as MemberState)}
      />
      <HelperCaption>Who sees the whole section.</HelperCaption>
      {/* only when the canvas is NOT drawing this audience: `gateMembers` draws a section whose audience is the
          previewed visitor, so "Logged out" on an anonymous preview is drawn and says nothing (review, 2026-09-18) */}
      {visibility.value !== 'everyone' && visibility.value !== visibility.previews ? (
        <HelperCaption>
          The canvas is previewing {PREVIEWING[visibility.previews]}, so this section is not drawn here.
        </HelperCaption>
      ) : null}
    </div>
  )

  /* Story 9.1a — a header's drop-downs (P0·3), at the head of Content: authored here, or Ghost's own rows read-only, by the
     Data group's Nav children row */
  const navSource = (state.data?.['navigation'] as { children?: unknown } | undefined)?.children === 'ghost' ? 'ghost' : 'authored'
  const childrenPath = entry.navigation?.children
  const childrenDef = childrenPath === undefined ? undefined : entry.contentSchema[childrenPath]
  /** an item field's own limit, as a prop for the list, or nothing */
  const maxOf = (as: 'labelMax' | 'grandLabelMax', path: string) => {
    const max = entry.contentSchema[path]?.maxChars
    return max === undefined ? {} : { [as]: max }
  }
  // R-192: the list guards itself, so a child still OPENS to be read while reading along (`ItemList`'s way)
  const navChildren = childrenPath === undefined || childrenDef === undefined ? null : (
      <NavChildren
        key="nav-children"
        readOnly={readOnly}
        id={`${base}-nav-children`}
        items={navItems}
        source={navSource}
        value={state.content?.[childrenPath]}
        {...(ghostMajor === undefined ? {} : { major: ghostMajor })}
        {...(ghostVersion === undefined ? {} : { version: ghostVersion })}
        {...(navAdminHref === undefined ? {} : { adminHref: navAdminHref })}
        links={links}
        {...(childrenDef.atMin === undefined ? {} : { floorSentence: childrenDef.atMin })}
        {...(childrenDef.max === undefined ? {} : { max: childrenDef.max })}
        {...(childrenDef.atMax === undefined ? {} : { atMax: childrenDef.atMax })}
        {...maxOf('labelMax', `${childrenPath}[].label`)}
        {...maxOf('grandLabelMax', `${childrenPath}[].children[].label`)}
        floor={floor?.path === childrenPath ? floor.sentence : null}
        onFloor={(sentence) => setFloor({ path: childrenPath, sentence })}
        onChange={(next) => commit(setContent(entry, state, childrenPath, next), 'content')}
      />
  )

  // Section Settings is drawn for that one row even where the design declares nothing else for it, first, as
  // `SIDEBAR_GROUPS` orders the panel (R-113)
  const groups: SidebarGroupModel[] =
    audience === null || model.groups.some((g) => g.id === 'settings')
      ? model.groups
      : [{ id: 'settings', label: GROUP_LABELS.settings, rows: [], absent: [] }, ...model.groups]

  return (
    <Profiler id="settings" onRender={counted}>
    <div className="flex flex-col gap-3">
      {/* STORY 5.18 — at the head of the panel, directly above Section Settings and R-124's row, where the groups'
          closed accordions cannot hide it. Its button is OUTSIDE every `ReadOnly`: switching the source changes the
          view, never the site, so a session reading along keeps it (R-192). */}
      {note === undefined ? null : (
        <div data-shortfall className="flex flex-col items-start gap-2 rounded-sm bg-paper-sunk p-[9px_10px]">
          <span className="flex items-start gap-2">
            <InfoCircle size={13} className="mt-px shrink-0 text-ink-soft" />
            <span className="text-[11.5px] leading-[1.5] text-ink-soft">{note.words}</span>
          </span>
          <Button type="button" variant="secondary" size={32} data-shortfall-sample onClick={note.onSample}>
            {SOURCE_WORDS.toSample}
          </Button>
        </div>
      )}
      <div className="flex flex-col">
        {groups.map((group) => {
          // in the engine's order (R-113), which ends with the universal controls: the absent notes go just above them
          const at = group.rows.findIndex((r) => r.kind === 'control' && r.universal)
          const [rows, foot] = at === -1 ? [group.rows, []] : [group.rows.slice(0, at), group.rows.slice(at)]
          // R-192: each row guards itself, so an item list can keep its items OPENABLE — reading is not editing
          const draw = (r: (typeof rows)[number]) =>
            // DW-282 (Story 5.24e): each key carries its KIND, as the field ids do — a22/1 declares a `blurb` prop AND a
            // `blurb` control, and `read-blurb` twice was React's duplicate-key warning and a row it could drop
            r.kind === 'prop' ? (r.list !== undefined ? content(r) : <ReadOnly key={`read-prop-${r.path}`} on={readOnly}>{content(r)}</ReadOnly>)
            : r.kind === 'control' ? control(r)
            : null
          return (
            <Accordion
              key={group.id}
              id={`${base}-group-${group.id}`}
              title={group.label}
              open={open[group.id] === true}
              onToggle={() => setOpen({ ...open, [group.id]: open[group.id] !== true })}
            >
              <div className="flex flex-col gap-3 pb-3 pt-1">
                {group.id === 'settings' ? <ReadOnly on={readOnly}>{audience}</ReadOnly> : null}
                {group.id === 'content' ? navChildren : null}
                {inSets(rows).map((part) => (Array.isArray(part) ? (
                  // Story 9.1a (P0·4a, A1 spec §0·9) — a labelled group: its name above its switches, one decision with parts, in
                  // the bordered card A1-1's panel draws it in (its mono head, 8 px corners, 10 px in)
                  <div key={`set-${(part[0] as ControlRow).set}`} role="group" aria-label={(part[0] as ControlRow).set} data-control-set className="flex flex-col gap-[7px] rounded-[8px] border border-line-faint bg-paper-raised p-[10px]">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-ink-soft">{(part[0] as ControlRow).set}</span>
                    {part.map(draw)}
                  </div>
                ) : draw(part)))}
                {/* a query's rows are only ever Data's, drawn as one list per query */}
                <ReadOnly on={readOnly}>{data(rows.filter((r): r is DataRow => r.kind === 'data'))}</ReadOnly>
                {group.absent.map((note) => <Absent key={note} note={note} />)}
                {foot.map(draw)}
              </div>
            </Accordion>
          )
        })}
      </div>

      {/* Story 5.16 — D5d's row, always visible between the groups and the foot, on the main feed alone */}
      {page === undefined ? null : (
        <div data-page-row>
          <Segmented
            id={`${base}-page`}
            label={PREVIEW_PAGE}
            options={['1', '2']}
            active={String(page.value)}
            layout="inline"
            // R-181 (the owner, 2026-09-22): page 2 stands for every later page, and the row says so
            note={LATER_PAGES}
            onChange={(value) => page.onChange(value === '2' ? 2 : 1)}
          />
        </div>
      )}

      <ReadOnly on={readOnly}>
      <div className="flex flex-col items-start gap-2 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => {
            if (changes.length > 0) return openOnCancel(confirm.current)
            // off, then on in the next frame, so a second press is announced again rather than changing nothing
            setNothingToReset(false)
            requestAnimationFrame(() => setNothingToReset(true))
          }}
          className={`inline-flex items-center gap-[6px] text-[12px] text-ink-soft hover:text-ink ${ring}`}
        >
          <Undo size={13} />
          Reset this design
        </button>
        <div role="status">
          {nothingToReset ? (
            <HelperCaption>
              Nothing to reset: every setting is already this design&apos;s default.{darkKept ? ' Dark overrides stay as they are.' : ''}
            </HelperCaption>
          ) : null}
        </div>

        {/* R-133's FIRST entry point (owner, 2026-09-18) — the two acts are neighbours in meaning, so they read as a
            pair and it needs no new pattern. ALWAYS PRESENT, never greyed: with nothing stored it says so under
            itself instead of asking, which is R-12's rule and the shape "Reset this design" above it already uses.
            The confirm is `editor.tsx`'s, because the Layers `⋯` menu opens the same one. */}
        {onClearDark === undefined ? null : (
          <>
            <button
              type="button"
              onClick={() => {
                // R-344: offered whenever this section holds a dark override, in force or kept for another design
                // and the editor's own count decides last: a panel a render behind the Clear just made says "Nothing to clear" too
                if ((overridden.length > 0 || remembered) && onClearDark() !== false) return
                setNothingToClear(false)
                requestAnimationFrame(() => setNothingToClear(true))
              }}
              className={`inline-flex items-center gap-[6px] text-[12px] text-ink-soft hover:text-ink ${ring}`}
            >
              <MoonBadge label="" />
              Clear dark overrides
            </button>
            <div role="status">
              {nothingToClear ? (
                <HelperCaption>
                  Nothing to clear: this section&apos;s dark version already follows its light one.
                </HelperCaption>
              ) : null}
            </div>
          </>
        )}
      </div>
      </ReadOnly>

      <dialog
        ref={confirm}
        onClick={closeOnBackdrop}
        aria-labelledby={`${base}-reset-title`}
        aria-describedby={`${base}-reset-body`}
        className={`${sheet} gap-[18px]`}
      >
        <div className="flex flex-col gap-[6px]">
          <h2 id={`${base}-reset-title`} className={title}>
            Reset this design?
          </h2>
          <p id={`${base}-reset-body`} className="text-ui-dense leading-[1.55] text-ink-soft">
            Removes your {changes.length} {changes.length === 1 ? 'change' : 'changes'} — {inWords(changes)} — from
            this design. {darkKept ? 'Your words, pictures and dark overrides stay.' : 'Your words and pictures stay.'}
          </p>
        </div>
        <div className="flex justify-end gap-[10px]">
          <Button type="button" variant="secondary" size={36} data-cancel onClick={() => confirm.current?.close()}>
            Cancel
          </Button>
          {/* R-192: the one button here that edits. A box left open by a session that has just stopped holding can
              still be closed — Cancel is not an edit — but it cannot reset anything. */}
          <ReadOnly on={readOnly}>
          <Button
            type="button"
            variant="coral"
            size={36}
            onClick={() => {
              confirm.current?.close()
              commit(resetSection(entry, state), 'content')
            }}
          >
            Reset design
          </Button>
          </ReadOnly>
        </div>
      </dialog>
    </div>
    </Profiler>
  )
})
