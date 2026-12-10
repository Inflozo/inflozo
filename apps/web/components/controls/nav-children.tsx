'use client'

/* STORY 9.1a — a header's drop-downs in the panel (A1 spec §0·5 and §20), P0·3's controls and its Ghost-sourced card, mounted by
   name (`P0-3 Item List Controls.dc.html`).

   AUTHORED IN INFLOZO: under each of Ghost's menu items, its children — and each child's own links, two levels and never a
   third — added, edited, moved and removed here. A new link arrives with words and a destination, never as an empty shell.
   Remove never greys (R-12): at a drop-down's floor — the last child of an item that points at no page (`#`) — it removes
   nothing and answers with the category's sentence. A child is keyed by its Ghost item's URL; one whose item has left
   Ghost's navigation stays stored and the panel says so.

   FROM GHOST NAVIGATION: Ghost's own rows, read-only, each with its prefix role, under one "Edit navigation in Ghost" row —
   never an Add button (a theme does not write site settings). The roles are the menu's own nesting (`menuNodes`), so the
   panel and both emitters cannot disagree. Where the theme has no `split` — Ghost 5, and Ghost 6.0–6.4 (`menuMajor`) — the
   menu prints Ghost's list as it stands, so the rows do too, with no roles, and the card says so. */

import { useRef, useState, type ReactNode } from 'react'
import { menuNodes } from '@inflozo/section-runtime'
import { AddButton } from '@/components/kit/button'
import { ReadOnly, ring } from '@/components/kit/greyed'
import { DragGrip } from '@/components/kit/grip'
import { AlertCircle, Copy, ExternalLink } from '@/components/kit/icons'
import { Menu } from '@/components/kit/select'
import { arrowKeys, openMenu } from '@/lib/menu'
import { HelperCaption } from '@/components/kit/labels'
import { TextInput } from '@/components/kit/input'
import { LinkPicker, type LinkResources } from './link-picker'
import { orphanSentence } from '@/lib/nav-children'

export type NavItem = { label: string; url: string }
type Leaf = { label?: unknown; url?: unknown }
type Child = Leaf & { parent?: unknown; parentLabel?: unknown; description?: unknown; children?: unknown }

const text = (v: unknown): string => (typeof v === 'string' ? v : '')
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
/** P0·3: a new link arrives with content — the words and the address the category's spec names (A1 spec §20) */
const fresh = (): Leaf => ({ label: 'New link', url: { href: '/' } })

/** P0-3's row (`ItemList`'s anatomy): a Move handle — ⌥↑ / ⌥↓ on it — the item's words as its name, which opens its fields
 *  beneath, and an overflow holding Duplicate and Remove and nothing else. With no `onOpen` the fields are always shown and the
 *  name is plain words — never a disclosure button that does nothing (a grandchild's row). */
function Row({ id, name, open = true, onOpen, onMove, onDuplicate, onRemove, readOnly, children }: {
  id: string; name: string; open?: boolean; onOpen?: () => void; onMove: (by: -1 | 1) => void; onDuplicate: () => void; onRemove: () => void; readOnly: boolean; children: ReactNode
}) {
  const menu = `${id}-menu`
  return (
    <li className="flex flex-col gap-2" data-nav-row>
      <div className="flex items-center gap-[6px] rounded-[8px] border border-line bg-surface px-[8px] py-[7px]">
        <ReadOnly on={readOnly}>
        <button
          type="button"
          aria-label={`Move ${name}`}
          onKeyDown={(e) => {
            if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
            e.preventDefault()
            onMove(e.key === 'ArrowUp' ? -1 : 1)
          }}
          className={`flex h-[22px] w-4 shrink-0 items-center justify-center rounded-[4px] ${ring}`}
        >
          <DragGrip />
        </button>
        </ReadOnly>
        {onOpen === undefined ? (
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">{name}</span>
        ) : (
          <button type="button" id={`${id}-open`} aria-expanded={open} onClick={onOpen} className={`min-w-0 flex-1 truncate rounded-[4px] text-left text-[12.5px] font-medium text-ink ${ring}`}>
            {name}
          </button>
        )}
        <ReadOnly on={readOnly}>
        <button
          type="button"
          aria-label={`More for ${name}`}
          popoverTarget={menu}
          onClick={(event) => {
            const el = document.getElementById(menu)
            if (el) openMenu(el, event.currentTarget, { side: 'down', align: 'right' })
          }}
          className={`inline-flex size-[22px] shrink-0 items-center justify-center rounded-[6px] text-[12px] font-bold tracking-[1px] text-ink-soft hover:bg-paper hover:text-ink ${ring}`}
        >
          …
        </button>
        <div id={menu} popover="auto" onKeyDown={arrowKeys} className="border-0 bg-transparent p-0">
          <Menu label={name} items={[{ label: 'Duplicate', icon: <Copy size={13} />, onSelect: onDuplicate }, { label: 'Remove', danger: true, onSelect: onRemove }]} />
        </div>
        </ReadOnly>
      </div>
      {open ? <div role="group" aria-label={name} className="flex flex-col gap-3 rounded-sm border border-line bg-surface p-[10px]"><ReadOnly on={readOnly}>{children}</ReadOnly></div> : null}
    </li>
  )
}

/** One link's words and destination; the words' limit is the prop's own `maxChars` */
const Fields = ({ id, leaf, max, links, onChange }: { id: string; leaf: Leaf; max: number | undefined; links: LinkResources; onChange: (next: Leaf) => void }) => (
  <>
    <TextInput id={`${id}-label`} label="Label" value={text(leaf.label)} maxLength={max} onChange={(e) => onChange({ label: e.target.value })} />
    <LinkPicker id={`${id}-url`} label="Link" value={leaf.url} resources={links} onChange={(link) => onChange({ url: link ?? undefined })} />
  </>
)

export type NavChildrenProps = {
  id: string
  /** Ghost's primary navigation as the site holds it — the items children hang under */
  items: readonly NavItem[]
  source: 'authored' | 'ghost'
  /** the stored `children` list */
  value: unknown
  /** the menu's major (`menuMajor`): '6' nests Ghost's prefixes; anything else prints Ghost's list as it stands */
  major?: '5' | '6'
  /** S11a's chip for the site's Ghost ("Ghost 6.4"), named where the menu prints Ghost's list as it stands */
  version?: string
  /** each label's limit — the child's and the grandchild's own `maxChars` */
  labelMax?: number
  grandLabelMax?: number
  /** P0-3's ceiling per parent (`children`'s `max`, A1 spec §1's "≤ 8 per parent"), and its sentence (`atMax`) */
  max?: number
  atMax?: string
  /** where Ghost Admin's navigation settings are, for "Edit navigation in Ghost" */
  adminHref?: string
  links: LinkResources
  /** the category's floor sentence (`children`'s `atMin`) */
  floorSentence?: string
  /** the sentence the last Remove answered with, under the list until the next edit */
  floor: string | null
  /** R-192 — a session reading along: a child still OPENS so its fields can be read; nothing moves, adds, duplicates or
   *  removes, and the fields do not edit (`ItemList`'s way) */
  readOnly?: boolean
  onFloor: (sentence: string) => void
  onChange: (next: Child[]) => void
}

export function NavChildren({ id, items, source, value, major, version, labelMax, grandLabelMax, max, atMax, adminHref, links, floorSentence, floor, onFloor, onChange, readOnly = false }: NavChildrenProps) {
  const all = list<Child>(value)
  /* A KEY PER STORED CHILD, which carries no id of its own: moved with every edit made here, so an open row — its fields and
     its Link Picker's state — stays with its child when one before it is removed, moved or duplicated. A list changed from
     elsewhere to another length (an undo) is keyed afresh. ponytail: an outside reorder of the same length keeps the keys by
     place; an id on the stored child is the upgrade if that ever matters. */
  const keys = useRef<{ next: number; of: number[] }>({ next: 0, of: [] })
  if (keys.current.of.length !== all.length) keys.current.of = all.map(() => keys.current.next++)
  const keyOf = keys.current.of
  const fresh_ = () => keys.current.next++
  /** the child whose fields are open beneath its row, by its key */
  const [opened, setOpened] = useState<number | null>(null)
  if (source === 'ghost') {
    // the menu's own nesting where the theme nests (`menuNodes`, Ghost 6.5 on); elsewhere Ghost's list as it stands
    type GhostRow = { label: string; role: '+ parent' | '- child' | null }
    const rows: GhostRow[] = major === '6'
      ? menuNodes(items, { source: 'ghost', byParent: new Map() }, { major }).flatMap((n): GhostRow[] =>
          n.kind === 'group'
            ? [{ label: n.label, role: '+ parent' }, ...n.children.map((c): GhostRow => ({ label: c.kind === 'link' ? c.label : '', role: '- child' }))]
            : [{ label: n.kind === 'link' ? n.label : '', role: null }])
      : items.map((item) => ({ label: item.label, role: null }))
    return (
      <div className="flex flex-col gap-2 rounded-sm border border-line bg-paper-sunk p-[10px]" data-nav-ghost>
        <span className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-medium text-ink">Nav items</span>
          <span className="rounded-pill bg-paper px-[7px] py-[1px] text-[10.5px] font-medium text-ink-soft">From Ghost</span>
        </span>
        <ul className="flex flex-col gap-[3px] text-[12px]">
          {rows.map(({ label, role }, i) => (
            <li key={i} className={`flex items-center justify-between gap-2 ${role === '- child' ? 'ps-4' : ''}`}>
              <span className="truncate text-ink">{label}</span>
              {role === null ? null : <span className="shrink-0 font-mono text-[11px] text-ink-soft">{role}</span>}
            </li>
          ))}
        </ul>
        {major === '5' ? <HelperCaption>This site runs {version ?? 'Ghost 5'}, so its menu prints Ghost&apos;s own list as it stands, with the + and - in the words.</HelperCaption> : null}
        {adminHref === undefined ? null : (
          <a href={adminHref} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-[6px] text-[12px] text-ink-soft hover:text-ink ${ring}`}>
            <ExternalLink size={12} /> Edit navigation in Ghost
          </a>
        )}
      </div>
    )
  }

  const at = (parent: string) => all.map((c, i) => [c, i] as const).filter(([c]) => text(c.parent) === parent)
  /** a list written here, with its keys moved the same way */
  const send = (next: Child[], nextKeys: number[]) => {
    keys.current.of = nextKeys
    onChange(next)
  }
  const write = (i: number, next: Child | null) =>
    next === null ? send(all.filter((_, j) => j !== i), keyOf.filter((_, j) => j !== i)) : onChange(all.map((c, j) => (j === i ? next : c)))
  const move = (i: number, by: -1 | 1, parent: string) => {
    const mine = at(parent).map(([, j]) => j)
    const to = mine[mine.indexOf(i) + by]
    if (to === undefined) return
    const swap = <T,>(xs: readonly T[]): T[] => xs.map((x, j) => (j === i ? xs[to] as T : j === to ? xs[i] as T : x))
    send(swap(all), swap(keyOf))
  }
  const orphans = [...new Set(all.map((c) => text(c.parent)))].filter((p) => !items.some((it) => it.url === p))

  return (
    <div className="flex flex-col gap-3" data-nav-authored>
      {items.map((item, n) => {
        const mine = at(item.url)
        // P0-3's ceiling, per parent: Add greys with the category's sentence, and Duplicate answers with it (as `ItemList`'s does)
        const full = max !== undefined && mine.length >= max
        return (
          // by place: two of Ghost's items may share an address (two `#` parents), and the children's model keys by it (the spec's)
          <div key={n} className="flex flex-col gap-[6px]">
            {/* P0-3's list head: the item it hangs under, and the range line in mono ("2–6 · 6 used") where the list has a ceiling */}
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium text-ink">{item.label}</span>
              <span className="shrink-0 font-mono text-[11px] text-ink-soft">
                {max !== undefined ? `${item.url === '#' ? 1 : 0}–${max} · ${mine.length} used` : mine.length === 0 ? item.url : `${mine.length} used`}
              </span>
            </span>
            {mine.length === 0 ? null : (
              <ul className="flex flex-col gap-px">
                {mine.map(([c, i]) => (
                  <Row
                    key={keyOf[i]}
                    id={`${id}-c${i}`}
                    name={text(c.label) || 'New link'}
                    readOnly={readOnly}
                    open={opened === keyOf[i]}
                    onOpen={() => setOpened(opened === keyOf[i] ? null : keyOf[i] ?? null)}
                    onMove={(by) => move(i, by, item.url)}
                    onDuplicate={() => {
                      if (full && atMax !== undefined) return onFloor(atMax)
                      send([...all.slice(0, i + 1), structuredClone(c), ...all.slice(i + 1)], [...keyOf.slice(0, i + 1), fresh_(), ...keyOf.slice(i + 1)])
                    }}
                    onRemove={() => {
                      // R-12: Remove never greys; at a drop-down's floor — the last child of an item that points at no page
                      // (`#`) — it removes nothing and answers with the category's sentence
                      if (mine.length === 1 && item.url === '#' && floorSentence !== undefined) return onFloor(floorSentence)
                      if (opened === keyOf[i]) setOpened(null)
                      write(i, null)
                    }}
                  >
                    <Fields id={`${id}-c${i}`} leaf={c} max={labelMax} links={links} onChange={(next) => write(i, { ...c, ...next })} />
                    {/* its own links, the second level and never a third: the same rows, indented against a hairline */}
                    <div className="ms-[6px] flex flex-col gap-[6px] border-s border-line ps-[10px]">
                      <span className="text-[11.5px] text-ink-soft">Its own links</span>
                      <ul className="flex flex-col gap-px">
                        {list<Leaf>(c.children).map((g, k, gs) => (
                          <Row
                            key={k}
                            id={`${id}-c${i}-g${k}`}
                            name={text(g.label) || 'New link'}
                            readOnly={readOnly}
                            onMove={(by) => {
                              const to = k + by
                              if (to < 0 || to >= gs.length) return
                              const next = [...gs]
                              ;[next[k], next[to]] = [next[to] as Leaf, next[k] as Leaf]
                              write(i, { ...c, children: next })
                            }}
                            onDuplicate={() => write(i, { ...c, children: [...gs.slice(0, k + 1), structuredClone(g), ...gs.slice(k + 1)] })}
                            onRemove={() => write(i, { ...c, children: gs.filter((_, y) => y !== k) })}
                          >
                            <Fields id={`${id}-c${i}-g${k}`} leaf={g} max={grandLabelMax} links={links} onChange={(next) => write(i, { ...c, children: gs.map((x, y) => (y === k ? { ...x, ...next } : x)) })} />
                          </Row>
                        ))}
                      </ul>
                      <AddButton id={`${id}-add-c${i}`} onClick={() => write(i, { ...c, children: [...list<Leaf>(c.children), fresh()] })}>
                        + Add link<span className="sr-only"> under {text(c.label)}</span>
                      </AddButton>
                    </div>
                  </Row>
                ))}
              </ul>
            )}
            {/* the item's words are kept with the child, so the panel can name the item should it leave Ghost's navigation */}
            <ReadOnly on={readOnly}>
            <AddButton
              id={`${id}-nav-add-${n}`}
              greyed={full && atMax !== undefined ? { reason: atMax } : undefined}
              onClick={() => send([...all, { parent: item.url, parentLabel: item.label, ...fresh(), description: '', children: [] }], [...keyOf, fresh_()])}
            >
              + Add child<span className="sr-only"> under {item.label}</span>
            </AddButton>
            </ReadOnly>
          </div>
        )
      })}
      {orphans.map((p) => {
        const mine = all.filter((c) => text(c.parent) === p)
        // A1's sentence, word for word: the item by the words it had when its child was added (its address, for a child
        // stored before the words were kept)
        const name = text(mine.find((c) => text(c.parentLabel) !== '')?.parentLabel) || p
        return <HelperCaption key={p}>{orphanSentence(name, mine.length)}</HelperCaption>
      })}
      <div role="status">
        {floor === null ? null : (
          <p className="mt-[2px] flex items-start gap-2 rounded-sm bg-coral-tint p-[9px_10px] text-[11.5px] leading-[1.5] text-ink">
            <AlertCircle size={13} className="mt-px shrink-0 text-coral-text" />
            {floor}
          </p>
        )}
      </div>
    </div>
  )
}
