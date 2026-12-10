'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { orbitWeekly } from '@inflozo/library'
import type { IconLookup, SectionRegistryEntry } from '@inflozo/library'
import { defaultContent, stampControls, storedFor } from '@inflozo/section-runtime'
import type { ControlState, MemberState, RuntimeElement } from '@inflozo/section-runtime'
import { loadIcons } from '@/components/controls/icon-picker'
import type { LinkResources } from '@/components/controls/link-picker'
import type { ImageSource } from '@/components/controls/image-picker'
import { Sidebar, type Edit } from '@/components/controls/sidebar'
import { slimScrollbar } from '@/components/kit/greyed'
import { Segmented } from '@/components/kit/segmented'
import { Select } from '@/components/kit/select'
import { canvasAssets as assetsFor, canvasSrc as appCanvasSrc, imagesIn, mountSections, packed, renderSection, shownRows } from '@/lib/canvas'
import { isApp } from '@/routing'

/* THE PILOTS WORKSPACE — `/controls`' review (Story 4.5), fed the library's designs (Story 4.10's pilots first).

   The same page shape as `controls/review.tsx`, and read that file for the why of each part: a workspace the height
   of the window, the canvas a same-origin iframe with no script that this file writes into, a CONTROL change stamped
   onto the root inside its own handler, any other change re-rendered with `renderCanvas` and timed onto the iframe as
   `data-render-ms`, and the docked panel on the right.

   What is new is THE SWITCHER, in the canvas chrome and never in the panel (`P0-6 Editor State Switcher.dc.html:24-44`;
   the member state is `S4 Editor.dc.html:370`, S4d): the pilot; Light · Dark, as `data-mode` on the canvas `<html>`;
   Desktop 1440 · Tablet 834 · Phone 390, the iframe AT that width — so the design's own media queries read it — and
   scaled down to fit the pane; View as Signed out · Free · Paid, the `member` a render is handed; Page, on a design
   that paginates; and Show to on every design whose category carries R-124's Member visibility row — the editor's own
   rule, `carriesMemberVisibility`, handed in by the page (DW-171). Orbit Weekly feeds every render through
   `templateContext`, the same context `tools/check-snapshots.mjs` renders against. Every module mount gets
   `js-enabled` and no script — the state `core` leaves it in on a live page (Story 4.7). Nothing is saved.

   THE RENDER ITSELF IS `lib/canvas.ts` since Story 5.1, shared with the editor, and the canvas document is the one
   `/canvas` route both pages frame — so the editor and this page emit the same markup for the same design. */

type Rows = Readonly<Record<string, Readonly<Record<string, { newest: readonly unknown[]; oldest: readonly unknown[] }>>>>
type Mode = 'light' | 'dark'
type Feed = orbitWeekly.FeedState
type Visitor = Exclude<MemberState, 'everyone'>

const WIDTHS = [
  { value: '1440', label: 'Desktop' },
  { value: '834', label: 'Tablet' },
  { value: '390', label: 'Phone' },
]
const VISITORS = [
  { value: 'anonymous', label: 'Signed out' },
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
]
const FEEDS = [
  { value: 'first', label: 'First' },
  { value: 'middle', label: 'Middle' },
  { value: 'last', label: 'Last' },
  { value: 'empty', label: 'Empty' },
]
const SHOW_TO = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'anonymous', label: 'Signed out' },
  { value: 'free', label: 'Free members' },
  { value: 'paid', label: 'Paid members' },
]

export function Review({
  entries,
  rows,
  memberVisibility,
  packs,
  packSwatches,
  links,
  pool,
  timezone,
  canvasSrc,
  images,
  children,
}: {
  entries: SectionRegistryEntry[]
  rows: Rows
  /** per design id: does its category carry R-124's Member visibility row (`carriesMemberVisibility`)? */
  memberVisibility: Readonly<Record<string, boolean>>
  /** Story 6.2 — Appendix D §D.d's presets, in its order, Paper first: the Pack menu's rows */
  packs: readonly { id: string; name: string }[]
  /** per preset, per mode: the Background role's dots, so they follow the pack and the mode the canvas is painted in */
  packSwatches: Readonly<Record<string, Readonly<Record<Mode, Readonly<Record<string, string>>>>>>
  links: LinkResources
  pool: readonly { id: string; bytes: number }[]
  timezone: string
  /** Story 7.4 — the canvas document's address: the app's `/canvas` unless handed one — the keyboard harness's own route
   *  (`harnessCanvasSrc`), so `/app/harness/pilots` paints with no session */
  canvasSrc?: string | undefined
  /** Story 9.1a — the owner's image library for the Image Picker (`/controls`' own), absent on the keyboard harness's mount */
  images?: ImageSource
  children?: ReactNode
}) {
  const [id, setId] = useState(entries[0]?.id ?? '')
  const entry = entries.find((e) => e.id === id) ?? entries[0]
  const [states, setStates] = useState<Record<string, ControlState>>(() =>
    Object.fromEntries(entries.map((e) => [e.id, { content: defaultContent(e.contentSchema), controls: {}, data: {}, darkOverrides: {} }])),
  )
  const [mode, setMode] = useState<Mode>('light')
  // Story 6.2 — the preset the canvas document is drawn in (`/canvas?pack=`): a change loads that document, and its
  // `load` paints the pilot again, as the first one did
  const [pack, setPack] = useState(packs[0]?.id ?? 'paper')
  const [width, setWidth] = useState(1440)
  const [member, setMember] = useState<Visitor>('anonymous')
  const [feed, setFeed] = useState<Feed>('first')
  const [visibility, setVisibility] = useState<MemberState>('everyone')
  const [height, setHeight] = useState(600)
  const [pane, setPane] = useState(1000)
  const frame = useRef<HTMLIFrameElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const icons = useRef<IconLookup | null>(null)
  // the handlers read the latest values through here, as controls/review.tsx does
  const latest = useRef({ id, states, mode, member, feed, visibility })
  latest.current = { id, states, mode, member, feed, visibility }

  const paginates = entry !== undefined && /\bdata-pagination=/.test(entry.html)
  const showsTo = entry !== undefined && memberVisibility[entry.id] === true

  const canvas = () => {
    const doc = frame.current?.contentDocument
    const mount = doc?.getElementById('canvas')
    return doc && mount ? { doc, mount } : null
  }

  const canvasAssets = assetsFor(pool)
  const shown = (e: SectionRegistryEntry, s: ControlState) => shownRows(e, s, rows[e.id])
  const appBase = appCanvasSrc(isApp(usePathname()))
  const base = canvasSrc ?? appBase
  // Story 6.3: the editor's own address rule (`packed`) — Paper's address carries no pack
  const src = packed(base, pack)
  // the Background role's dots, in the pack and (below) the mode the canvas is painted in
  const swatches = packSwatches[pack] as (typeof packSwatches)[string]

  const paint = () => {
    const c = canvas()
    const lookup = icons.current
    const now = latest.current
    const e = entries.find((x) => x.id === now.id)
    if (!c || !lookup || !frame.current || !e) return
    const s = now.states[e.id] ?? {}
    c.doc.documentElement.setAttribute('data-mode', now.mode)
    const started = performance.now()
    try {
      // Story 6.5 — the defect found at Create: the mode's slice, as the editor's paint takes it, so a dark override the
      // Sidebar saves in Dark is drawn here too (it was saved, its moon shown, and the canvas drew the light value)
      mountSections(c.mount, renderSection(c.doc, e, { ...s, controls: storedFor(e, s, now.mode) }, {
        target: e.compileTarget[0] as string,
        rows: rows[e.id],
        feed: now.feed,
        member: now.member,
        visibility: memberVisibility[e.id] === true ? now.visibility : 'everyone',
        // Story 9.1a — an image the panel chose from the owner's library is drawn through the canvas route, as `/controls` does
        assets: { ...canvasAssets, ...Object.fromEntries(imagesIn(s.content).map((id) => [id, `../canvas?image=${id}`])) },
        icons: lookup,
      }))
    } catch (error) {
      // loudly: a pilot that will not render is a broken story, and the sentence is the finding
      c.mount.textContent = `${e.id} could not be drawn: ${(error as Error).message}`
    }
    frame.current.dataset.renderMs = (performance.now() - started).toFixed(1)
    frame.current.dataset.pilot = e.id
    measure()
  }

  const measure = () => {
    const c = canvas()
    // the SECTION's height, not the document's: a document is never shorter than its iframe, so it could only grow
    if (c) setHeight(Math.max(240, Math.ceil(c.mount.getBoundingClientRect().height)))
  }

  const onChange = (next: ControlState, kind: Edit) => {
    const all = { ...latest.current.states, [id]: next }
    latest.current = { ...latest.current, states: all }
    setStates(all)
    if (kind === 'control' && entry) {
      const root = canvas()?.mount.firstElementChild
      // no root: the section is gated away (Show to, or a root data-if), so there is nothing to stamp — re-render
      if (!root) return paint()
      stampControls(root as unknown as RuntimeElement, { controlSchema: entry.controlSchema, universals: entry.universals, controls: storedFor(entry, next, latest.current.mode) })
      measure()
    } else paint()
  }

  // every chrome switch re-renders; the iframe keeps its document
  useEffect(() => {
    paint()
    // paint reads the latest values through `latest`
  }, [id, mode, member, feed, visibility])

  // the iframe is laid out at the chosen width, so its height follows the section's at that width
  useLayoutEffect(() => {
    requestAnimationFrame(measure)
  }, [width])

  useEffect(() => {
    let alive = true
    const el = frame.current
    const ready = () => paint()
    void loadIcons().then(
      (m) => {
        if (!alive) return
        icons.current = m.iconDrawing
        paint()
      },
      () => {
        const c = canvas()
        if (alive && c) c.mount.textContent = 'The icons could not be loaded, so the section cannot be drawn. Reload the page to try again.'
      },
    )
    if (el?.contentDocument?.readyState === 'complete') ready()
    el?.addEventListener('load', ready)
    const watch = new ResizeObserver(([row]) => setPane(row?.contentRect.width ?? 1000))
    if (box.current) watch.observe(box.current)
    return () => {
      alive = false
      el?.removeEventListener('load', ready)
      watch.disconnect()
    }
    // mount only
  }, [])

  const scale = Math.min(1, pane / width)
  const state = entry ? (states[entry.id] ?? {}) : {}

  return (
    <div className="flex flex-1 flex-col tablet:h-dvh tablet:flex-none tablet:flex-row tablet:overflow-hidden">
      <div className={`flex min-h-0 min-w-0 flex-1 flex-col gap-4 px-4 py-6 tablet:overflow-y-auto tablet:px-8 ${slimScrollbar}`}>
        {children}
        <div role="toolbar" aria-label="Canvas state" className="flex flex-wrap items-end gap-x-5 gap-y-3 rounded border border-line bg-paper p-3">
          <div className="min-w-[320px] flex-[2]">
            <Segmented id="pilot" label="Pilot" options={entries.map((e) => ({ value: e.id, label: e.name }))} active={id} onChange={setId} />
          </div>
          <div className="min-w-[160px]">
            <Select
              id="pack"
              label="Pack"
              value={packs.find((p) => p.id === pack)?.name ?? pack}
              options={packs.map((p) => ({ value: p.id, label: p.name, active: p.id === pack }))}
              onSelect={setPack}
            />
          </div>
          <div className="min-w-[140px]">
            <Segmented id="mode" label="Mode" options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} active={mode} onChange={(v) => setMode(v as Mode)} />
          </div>
          <div className="min-w-[220px]">
            <Segmented id="width" label="Width" options={WIDTHS} active={String(width)} onChange={(v) => setWidth(Number(v))} />
          </div>
          <div className="min-w-[220px]">
            <Segmented id="member" label="View as" options={VISITORS} active={member} onChange={(v) => setMember(v as Visitor)} />
          </div>
          {paginates ? (
            <div className="min-w-[240px]">
              <Segmented id="feed" label="Page" options={FEEDS} active={feed} onChange={(v) => setFeed(v as Feed)} />
            </div>
          ) : null}
          {showsTo ? (
            <div className="min-w-[320px]">
              <Segmented id="show-to" label="Show to" options={SHOW_TO} active={visibility} onChange={(v) => setVisibility(v as MemberState)} />
            </div>
          ) : null}
        </div>
        <div ref={box} className="w-full" style={{ height: height * scale }}>
          <iframe
            ref={frame}
            src={src}
            title={`${entry?.name ?? 'The pilot'} at ${width} pixels wide`}
            data-width={width}
            data-mode={mode}
            className="block origin-top-left rounded border border-line bg-surface"
            style={{ width, height, transform: `scale(${scale})` }}
          />
        </div>
      </div>
      <aside
        id="section-controls"
        aria-label="Section controls"
        className={`flex flex-col gap-3 border-t border-line bg-paper p-4 ${slimScrollbar} tablet:h-full tablet:w-[280px] tablet:shrink-0 tablet:overflow-y-auto tablet:border-l tablet:border-t-0`}
      >
        <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-soft">{entry?.name}</span>
        {entry ? (
          <Sidebar
            key={entry.id}
            entry={entry}
            state={state}
            onChange={onChange}
            // DW-198 (Story 5.24e): both modes' colours and the mode showing — a change made while previewing dark is a
            // dark override here, as it is in the editor
            swatches={swatches}
            mode={mode}
            timezone={timezone}
            links={links}
            {...(images === undefined ? {} : { images })}
            sourceRows={shown(entry, state)}
          />
        ) : null}
      </aside>
    </div>
  )
}
