'use client'

import Form from 'next/form'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { createContext, useContext, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Meter } from '@/components/assets/room'
import { Button, buttonClasses } from '@/components/kit/button'
import { openOnCancel } from '@/components/kit/dialog'
import { greyedProps, ring } from '@/components/kit/greyed'
import { Globe, Image, MenuLines, Plus, Projects, Search, Upload, X } from '@/components/kit/icons'
import { Lockup } from '@/components/kit/logo'
import { ASSET_FILES, ASSET_WORDS } from '@/lib/assets'
import { CONNECT_SITE_DIALOG } from '@/lib/connect-rule'
import { NEW_PROJECT_DIALOG } from '@/lib/projects'
import { isFull, type PlanId } from '@/lib/plan'
import { useRoom } from '@/lib/room'
import { isEditorPath } from '@/lib/editor'
import { storedTabSession } from '@/lib/lock-client'
import { stripApp } from '@/routing'
import { AccountMenu } from './account-menu'
import type { ShellUser } from '@/lib/shell-user'

/* ──────────────────────────────────────── S3 Dashboard.dc.html — the shell, 1440 and 390.

   Every value is read off the frame and never rounded (F-111): the 220px sidebar with its
   24/12/16 padding, the 64px top bar at 0 24, the 60px bar at 390 with its 0 12 0 6, the
   320×36 search field, the 44px touch targets. `tablet:` is the seam — the frame draws 1440
   and 390, and the sidebar holds from `tablet` (834) up.

   ABSENT, deliberately, and each is another epic's: the notifications bell (E13) and the
   what's-new sparkle (the epic's cut line). Absent, not greyed — there is nothing behind either
   of them to reach yet (UX-DR3). The storage meter under the nav is Story 8.3's (2026-12-09).

   AND ABSENT ON THE OWNER'S RULING: the 32px avatar the 390 frame draws at the right of the top
   bar. It and the account row inside ☰ read as one control duplicated, so the menu moved into
   the drawer and the top bar keeps ☰ · the wordmark · search (2026-09-05, spec question 2,
   option 1 — see account-menu.tsx, which carries the rest of that ruling).

   The shell lives in `(authed)/layout.tsx`, so every later authenticated surface is inside it
   by where its file sits. THE SURFACES THAT CARRY A TOP BAR are `BARS` below, the whole of the
   difference between them: Projects searches projects and offers "New project", Sites searches
   sites and offers "Connect site" (the owner's finding 5 on Story 3.2 — "make it similar to
   Projects page"), and Assets searches assets and offers "Upload" (S10a, Stories 8.1 and 8.2). Every
   other surface has neither, because there it would be a control with nothing to act on. */

/** STORY 5.22 — THE USER, FOR A SURFACE THE SHELL DRAWS NO CHROME AROUND. On an editor path the shell is `<main>` alone,
 *  so the Small Screen Notice has no account row to read the user off; D4f draws their avatar in its bar, and this is
 *  how it reaches it. Null where nothing provides it, and the notice then draws none. EXPORTED for the keyboard harness
 *  (DW-285), which sits outside the shell and hands its fixture user through this same provider, so `pnpm keyboard`
 *  reads the avatar the deployed walk reads. */
export const ShellUserContext = createContext<ShellUser | null>(null)
export const useShellUser = () => useContext(ShellUserContext)

const NAV = [
  { href: '/', label: 'Projects', Icon: Projects },
  { href: '/sites', label: 'Sites', Icon: Globe },
  { href: '/assets', label: 'Assets', Icon: Image },
] as const

/*
 * `proxy.ts` rewrites `app.inflozo.com/x` onto the internal `/app/x`, and on localhost the
 * internal prefix is reached directly — so the path a link is written with (`/sites`) and the
 * path the router reports can differ by exactly that prefix. `stripApp` is `routing.ts`'s own
 * strip, so "am I on the dashboard" is one answer at both addresses and one function under test.
 */
// A segment, never a prefix — `routing.ts:13` records `startsWith('/app')` eating /apply.
// `/start` IS Projects: the welcome screen is what the Projects page looks like while the account
// has nothing (the owner's Question 1 ruling on Story 3.8), so the item is current there too.
const isActive = (path: string, href: string) =>
  path === href || (href === '/' ? path === '/start' : path.startsWith(`${href}/`))

/** The one opener: the button is in the layout and the sheet is rendered by the page. */
export const openNewProject = () => {
  const sheet = document.getElementById(NEW_PROJECT_DIALOG)
  if (sheet instanceof HTMLDialogElement && !sheet.open) sheet.showModal()
}

/**
 * S3's coral call to action, in the three sizes the frames draw it: the top bar's 36, S3b's
 * centred 44, and 390's full-width 48 in the body. Coral is THE action of this surface and
 * appears once per view — the empty state and the top bar are never on screen together.
 */
export function NewProjectButton({ look }: { look: 'bar' | 'empty' | 'mobile' }) {
  if (look === 'mobile') {
    return (
      <button
        type="button"
        onClick={openNewProject}
        className={`h-12 w-full rounded bg-coral-text text-[15px] font-semibold text-surface transition-colors hover:bg-coral-text-hover ${ring}`}
      >
        + New project
      </button>
    )
  }
  return (
    <Button variant="coral" size={look === 'bar' ? 36 : 44} onClick={openNewProject}>
      <Plus size={look === 'bar' ? 14 : 15} />
      New project
    </Button>
  )
}

/**
 * S11a's "Connect site", in NewProjectButton's own three sizes: the top bar's 36, the empty
 * screen's centred 44, and 390's full-width 48 in the body. It is an `<a href="/sites/connect">`
 * and not a `<button>`: with JavaScript the click opens the sheet `sites/page.tsx` renders, and
 * without it the link IS the destination — the full-page handshake pair. `openOnCancel` rather
 * than `showModal()`, so the sheet opens with focus on its way out (kit/dialog.ts).
 */
export function ConnectSiteButton({ look }: { look: 'bar' | 'empty' | 'mobile' }) {
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    // A modified click is the user asking for a new tab, and the full page is what should open.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    const sheet = document.getElementById(CONNECT_SITE_DIALOG)
    if (!(sheet instanceof HTMLDialogElement) || sheet.open) return
    event.preventDefault()
    openOnCancel(sheet)
  }
  return (
    <a
      href="/sites/connect"
      onClick={open}
      className={
        look === 'mobile'
          ? `inline-flex h-12 w-full items-center justify-center gap-[7px] rounded bg-coral-text text-[15px] font-semibold text-surface transition-colors hover:bg-coral-text-hover ${ring}`
          : buttonClasses('coral', look === 'bar' ? 36 : 44)
      }
    >
      <Plus size={look === 'bar' ? 14 : 15} />
      Connect site
    </a>
  )
}

/** S10a's Upload, in the bar's 36 and 390's full-width 48: it opens the page's own file input (Story 8.1). STORY 8.3 — a full library
 *  greys it as D4b greys Create project (sunk paper, faint ink): still reached by Tab, and its reason, the card's second sentence, read
 *  out. The reason is its own, hidden beside it, because the bar is the layout's and stands while the page's card is still loading
 *  (Story 8.3's Review). */
export function UploadButton({ look }: { look: 'bar' | 'mobile' }) {
  const full = isFull(useRoom())
  const why = useId()
  const mobile = 'inline-flex h-12 w-full items-center justify-center gap-[7px] rounded text-[15px] font-semibold'
  const bar = 'inline-flex h-9 items-center justify-center gap-[7px] rounded px-4 text-ui-dense font-semibold'
  return (
    <>
      <button
        type="button"
        onClick={full ? undefined : () => document.getElementById(ASSET_FILES)?.click()}
        {...greyedProps(why, full ? { reason: ASSET_WORDS.uploadsOff } : undefined)}
        className={
          full
            ? `${look === 'mobile' ? mobile : bar} cursor-not-allowed bg-paper-sunk text-ink-faint ${ring}`
            : look === 'mobile'
              ? `${mobile} bg-coral-text text-surface transition-colors hover:bg-coral-text-hover ${ring}`
              : buttonClasses('coral', 36)
        }
      >
        <Upload size={look === 'bar' ? 14 : 15} strokeWidth={1.8} />
        {ASSET_WORDS.upload}
      </button>
      {full ? (
        <span id={`${why}-reason`} hidden>
          {ASSET_WORDS.uploadsOff}
        </span>
      ) : null}
    </>
  )
}

/**
 * THE SURFACES WITH A TOP BAR, and everything that differs between them. `what` is the noun the
 * field's label, its placeholder and the phone's button all read from, so another surface is a row
 * here rather than a branch in four places. `search` is how its search moves, where that is not a
 * navigation (Story 8.2).
 */
const BARS: Record<string, { what: string; action: ReactNode; search?: (q: string) => void }> = {
  '/': { what: 'projects', action: <NewProjectButton look="bar" /> },
  '/sites': { what: 'sites', action: <ConnectSiteButton look="bar" /> },
  '/assets': { what: 'assets', action: <UploadButton look="bar" />, search: searchAssets },
}

/**
 * STORY 8.2 — ASSETS SEARCHES WHAT ITS PAGE ALREADY HOLDS, so its search moves the address and asks the
 * server for nothing: Next copies a `pushState` into `useSearchParams`. A navigation would read the
 * page again, and one that fails is a whole page load, which loses the uploads (8.1's Review).
 */
export function searchAssets(q: string) {
  const to = q === '' ? location.pathname : `${location.pathname}?${new URLSearchParams({ q })}`
  if (to !== `${location.pathname}${location.search}`) window.history.pushState(null, '', to)
}

/**
 * The search is a GET form and that is the whole of its state: the field is in the layout and
 * the cards are in the page, and the URL is the one thing both already share, so `?q=` needs
 * no client state and no context. Enter searches.
 * ponytail: Enter-to-search; live filtering is a router.replace on input if the owner wants it.
 *
 * `next/form`, not a bare `<form>`: a bare GET is a full document navigation, which threw the
 * phone's field away the moment Enter was pressed — `searchOpen` is layout state and a reload
 * starts it closed. A client navigation keeps the layout, so the box the user typed into stays
 * on screen with the results under it (review, 2026-09-05). The action is the path the router
 * reports, so it is right on both hosts.
 */
function SearchField({
  id,
  wide,
  what,
  search,
  focused = false,
}: {
  id: string
  wide: boolean
  /** "projects", "sites" or "assets" — the label and the placeholder are composed from it, never typed. */
  what: string
  search?: (q: string) => void
  focused?: boolean
}) {
  const q = useSearchParams().get('q') ?? ''
  const pathname = usePathname()
  const field = useRef<HTMLInputElement>(null)
  const was = useRef(q)
  // The value is whatever the URL says, and a new URL is a new value. Never a new field: that took the
  // keyboard's place away with every search (Story 8.2).
  useEffect(() => {
    if (field.current && was.current !== q) field.current.value = q
    was.current = q
  }, [q])
  return (
    <Form
      action={pathname}
      role="search"
      // `next/form` stands aside for a submit that is already prevented
      onSubmit={
        search &&
        ((event) => {
          event.preventDefault()
          search(String(new FormData(event.currentTarget).get('q')).trim())
        })
      }
      className={`flex h-9 items-center gap-2 rounded-sm border border-line bg-surface px-[10px] has-[:focus-visible]:border-coral-text has-[:focus-visible]:shadow-focus ${
        wide ? 'w-full' : 'w-[320px]'
      }`}
    >
      <Search size={15} className="shrink-0 text-ink-soft" />
      <label htmlFor={id} className="sr-only">
        Search {what}
      </label>
      <input
        ref={field}
        id={id}
        name="q"
        type="search"
        defaultValue={q}
        // THE PHONE'S FIELD IS FOCUSED BY BEING RENDERED. The search button used to set the
        // state and then chase the field with a `requestAnimationFrame`, which fires before
        // React has committed the element — so the tap opened the field and left the cursor
        // nowhere (the owner's finding 7). `autoFocus` runs on mount, which is exactly when
        // the field exists, and mount is what the tap causes.
        autoFocus={focused}
        placeholder={`Search ${what}…`}
        className="min-w-0 flex-1 bg-transparent text-ui-dense text-ink caret-coral outline-none placeholder:text-ink-soft-aa [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd
        aria-hidden
        className="hidden shrink-0 rounded-[5px] border border-line px-[5px] py-px font-mono text-helper-caption text-ink-soft tablet:block"
      >
        ⌘K
      </kbd>
    </Form>
  )
}

// The frames (S3a/S3b and S3 · mobile) draw the word alone, because they predate the identity.
// THE LOGO IS THIS FILE'S ONE DEPARTURE FROM THEM — the owner ruled it on 2026-09-06 (DW-31 →
// Story 1.6). Everything else is the frame's: the three sizes, the link to the dashboard, and
// the one focus ring. `Lockup` carries the link and the ring, so the call sites do not change.
const Wordmark = ({ size }: { size: 19 | 20 }) => <Lockup size={size} href="/" />

function NavItem({
  href,
  label,
  Icon,
  active,
  big,
  onNavigate,
}: {
  href: string
  label: string
  Icon: (p: { size?: number }) => ReactNode
  active: boolean
  big: boolean
  onNavigate?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center rounded-sm transition-colors ${
        big ? 'gap-3 p-[12px_14px] text-[15px]' : 'gap-[10px] p-[8px_12px] text-ui-dense'
      } ${
        active
          ? big
            ? 'bg-paper font-semibold text-ink'
            : 'bg-surface font-semibold text-ink shadow-sm'
          : 'font-medium text-ink-soft hover:bg-paper-sunk'
      } ${ring}`}
    >
      <Icon size={big ? 18 : 16} />
      {label}
    </Link>
  )
}

export function Shell({
  user,
  plan,
  path: at,
  children,
}: {
  user: ShellUser
  plan: PlanId
  /** the surface, where its address does not say it: the keyboard harness's alone (Story 8.2) */
  path?: string
  children: ReactNode
}) {
  // EVERY signed-in page load judges this tab's lock id (Story 7.18a's review): a page that never read it left the mark a
  // reload leaves, so a tab copied from it — a project ⌘-clicked from Projects after a reload — passed for the reload and
  // shared the first tab's session again (`lib/lock-client.ts`, the owner's finding 2)
  useEffect(() => void storedTabSession(), [])
  // The raw path is what a navigation is written with; `stripApp` answers "where am I" at both
  // addresses (see the note above `isActive`).
  const here = usePathname()
  const path = at ?? stripApp(here)
  // The surface's own bar, or none. Sites got one on the owner's finding 5 (Story 3.2).
  const bar = BARS[path]
  const drawer = useRef<HTMLDialogElement>(null)
  // The phone's field is the ONLY way to see `?q`, and to clear it on any grid that still shows a
  // card (a no-match line has its own Clear search since Story 5.24b, DW-27), and closing it used to unmount the
  // field and leave the filter running: a grid showing "No projects match" — or a subset of the
  // user's own work — with nothing on screen to explain it and no way back but the browser's
  // Back button (review, 2026-09-06). Closing the search closes the search: the filter goes with
  // the field it was typed into.
  const q = useSearchParams().get('q') ?? ''
  // AND IT OPENS FOR A `?q` IT DID NOT TYPE. Closing the field was only half of that dead end:
  // the state still started `false`, so a refresh, a bookmark, a restored tab or a shared link
  // at 390 arrived at the filtered grid — or "No projects match …" — with no field on screen and
  // nothing to clear it, which is the same trap by the other door (review, 2026-09-06).
  const [searchOpen, setSearchOpen] = useState(Boolean(q))
  // …and for one it is taken Back to (Story 8.2): opened as the search arrives, and never held open by it, so a
  // press closes it at once and not when the server has answered (the review).
  const [last, setLast] = useState(q)
  if (last !== q) {
    setLast(q)
    if (q !== '') setSearchOpen(true)
  }
  const router = useRouter()
  const { what, search } = bar ?? {}
  // The effect below depends on WHETHER there is a search, not on which one: a boolean, so moving
  // between two surfaces that have one does not tear the listener down and put it back.
  const searches = what !== undefined

  // ⌘K (and Ctrl+K) puts the cursor in the field, whichever of the two is on screen: only one
  // is ever visible, so "the visible one" is unambiguous and needs no width test here.
  // Lower-cased, because Shift or Caps Lock reports `K`; and not under a modal, where the
  // field would be inert and, at 390, mount behind it (review, 2026-09-05).
  useEffect(() => {
    if (!searches) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      // …nor under an open menu: the field would take focus and leave the popover orphaned.
      if (document.querySelector('dialog[open], :popover-open')) return
      event.preventDefault()
      // At 390 the field is focused BY BEING MOUNTED (`autoFocus`, see SearchField) — a
      // `requestAnimationFrame` here fired before React committed it (the owner's finding 7).
      // At 1440 the field is already on screen, so it is simply the visible one.
      setSearchOpen(true)
      const fields = [...document.querySelectorAll<HTMLInputElement>('input[name="q"]')]
      fields.find((field) => field.offsetParent !== null)?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [searches])

  // THE EDITOR OWNS THE WINDOW (Story 5.1, S4a): on `/projects/<id>` and below the shell draws its `<main>` and nothing
  // else — no sidebar, no phone bar, no drawer. It is still the one `<main>` (`app-routes.test.ts`), so an editor-path
  // 404 lands inside it. After every hook, so the hook order is the same on every path.
  if (isEditorPath(path)) {
    return (
      <main className="flex min-h-dvh flex-col">
        <ShellUserContext value={user}>{children}</ShellUserContext>
      </main>
    )
  }

  /**
   * `showModal()` hands focus to the first focusable thing inside the panel, which is the
   * wordmark — and the ring the app draws around every focusable control then appeared around
   * the logo the moment ☰ was tapped (the owner's finding 5). The DIALOG takes the focus
   * instead: it is the thing that just opened, a screen reader announces it, Tab still walks
   * into the panel from there, and `tabIndex={-1}` is what makes an element focusable without
   * putting it in the tab order.
   */
  const openDrawer = () => {
    const panel = drawer.current
    if (!panel) return
    panel.showModal()
    panel.focus()
  }

  /**
   * A tap on the scrim closes the drawer (the owner's finding 4). A modal `<dialog>` does not
   * do this itself — the platform gives Escape and the focus trap, not light dismiss — and the
   * backdrop's clicks arrive on the dialog element, so "outside" is a rect test rather than a
   * target test alone: the panel's own padding is also the dialog element, and closing on a tap
   * in the padding would be the same bug with the sign flipped.
   *
   * The confirms and the New project sheet deliberately do NOT get this: a destructive confirm
   * that a stray tap dismisses is the thing the typed name exists to prevent, and Escape and
   * Cancel are their two ways out (EXPERIENCE.md § Destructive confirms).
   */
  const dismissDrawer = (event: MouseEvent<HTMLDialogElement>) => {
    const panel = drawer.current
    if (!panel || event.target !== panel) return
    const box = panel.getBoundingClientRect()
    const outside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    if (outside) panel.close()
  }

  const nav = (big: boolean, onNavigate?: () => void) => (
    <nav aria-label="Sections" className="flex flex-col gap-[2px]">
      {NAV.map((item) => (
        <NavItem
          key={item.href}
          {...item}
          big={big}
          active={isActive(path, item.href)}
          onNavigate={onNavigate}
        />
      ))}
      {/* under Assets, and in the landmark with it */}
      <Meter at={big ? 'drawer' : 'menu'} />
    </nav>
  )

  return (
    <div className="flex min-h-dvh flex-col tablet:flex-row">
      {/* ── the 220px sidebar, tablet and up */}
      <div className="hidden w-[220px] shrink-0 flex-col border-r border-line p-[24px_12px_16px] tablet:flex">
        {/* A landmark, so the wordmark is inside one (axe `region`, second review 2026-09-05). */}
        <header className="p-[0_12px_24px]">
          <Wordmark size={20} />
        </header>
        {nav(false)}
        <div className="mt-auto">
          <AccountMenu user={user} plan={plan} variant="sidebar" />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* ── the 60px bar at 390 */}
        <header className="flex h-[60px] shrink-0 items-center gap-2 border-b border-line p-[0_12px_0_6px] tablet:hidden">
          <button
            type="button"
            aria-label="Menu"
            onClick={openDrawer}
            className={`inline-flex size-11 items-center justify-center rounded-sm text-ink ${ring}`}
          >
            <MenuLines size={20} />
          </button>
          <Wordmark size={19} />
          <div className="ml-auto flex items-center">
            {what ? (
              <button
                type="button"
                aria-label={`Search ${what}`}
                aria-expanded={searchOpen}
                onClick={() => {
                  if (searchOpen && q) (search ?? (() => router.replace(here)))('')
                  setSearchOpen(!searchOpen)
                }}
                className={`inline-flex size-11 items-center justify-center rounded-sm text-ink-soft ${ring}`}
              >
                <Search size={18} />
              </button>
            ) : null}
          </div>
        </header>
        {what && searchOpen ? (
          <div className="border-b border-line p-[10px_12px] tablet:hidden">
            <SearchField id="q-mobile" wide what={what} search={search} focused />
          </div>
        ) : null}

        {/* ── the 64px top bar at 1440, on the surfaces that have one: the field on the left, the
            surface's own action on the right, the frame's rule under both (S3a :49, S11a :49). */}
        {bar ? (
          <div className="hidden h-16 shrink-0 items-center gap-3 border-b border-line px-6 tablet:flex">
            <SearchField id="q" wide={false} what={bar.what} search={search} />
            <div className="ml-auto">{bar.action}</div>
          </div>
        ) : null}

        {/* the user reaches the pages too (the review of 5.24e): Account's Sign out everywhere reads its id here, and with
            no provider on this branch it got null and signed out WITHOUT sending or erasing (R-214) — on production */}
        <main className="flex min-w-0 flex-1 flex-col">
          <ShellUserContext value={user}>{children}</ShellUserContext>
        </main>
      </div>

      {/* ── ☰: a modal dialog, so the scrim, Escape and the focus trap are the platform's.
          No `tablet:hidden` on it: closed, the user agent hides it anyway, and open across the
          seam (a tablet rotated) it would have been an invisible modal holding the page inert
          (review, 2026-09-05) — now it stays a closable panel until dismissed. */}
      <dialog
        ref={drawer}
        aria-label="Menu"
        tabIndex={-1}
        onClick={dismissDrawer}
        className="m-0 h-dvh max-h-dvh w-[300px] max-w-[300px] flex-col bg-surface p-[20px_14px_16px] shadow-lg outline-none backdrop:bg-scrim open:flex"
      >
        <div className="flex items-center justify-between p-[0_10px_20px]">
          <Wordmark size={20} />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => drawer.current?.close()}
            className={`-mt-[10px] -mr-3 inline-flex size-11 items-center justify-center rounded-sm text-ink-soft ${ring}`}
          >
            <X size={18} />
          </button>
        </div>
        {nav(true, () => drawer.current?.close())}
        {/* The phone's account menu, on the owner's ruling: this row opens it, upwards, and
            the top bar carries no second initial. */}
        <div className="mt-auto border-t border-line pt-1">
          <AccountMenu
            user={user}
            plan={plan}
            variant="drawer"
            onNavigate={() => drawer.current?.close()}
          />
        </div>
      </dialog>
    </div>
  )
}
