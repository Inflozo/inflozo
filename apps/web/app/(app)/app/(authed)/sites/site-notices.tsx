import type { ReactNode } from 'react'
import { Banner } from '@/components/kit/banner'
import { buttonClasses } from '@/components/kit/button'
import { greyedProps, reason, ring } from '@/components/kit/greyed'
import { ExternalLink } from '@/components/kit/icons'
import { Submit } from '@/components/kit/submit'
import { RoutesFallback } from '@/components/routes-fallback'
import { BindingChecklist } from '@/components/binding-checklist'
import { ChevronDown } from '@/components/kit/icons'
import { hostOf } from '@/lib/connect-rule'
import { adminAt, membersNotice, PAYWALL_WORDS } from '@/lib/paywall'
import { DEPLOY_WORDS, EXPORT_WORDS } from '@/lib/deploy'
import { exportDoor, INJECTION_COPY, PLAN_COPY, PORTAL_ANSWERS, PORTAL_COPY, PREVIEW_COPY, storedMembers } from '@/lib/probe-rule'
import { isFallback } from '@/lib/routes-upload'
import { BINDING_WORDS, type Binding } from '@/lib/template-binding'
import { answerPlan, answerPortal, dismissInjectionNotice, recheckPlan } from './actions'

/* ───────── STORY 3.3 — the four blocks the probes put on a Sites card, in this order: the
   one-time code-injection notice, the plan question, the Portal question, and B15's Preview-Only
   Notice (`B Missing Surfaces.dc.html:1188-1225`).

   EVERY CONTROL HERE IS A `<form action={serverAction}>` WITH A HIDDEN SITE ID, so all of them
   are plain forms and none of them needs state. The card is a server render, and the
   only thing that changes it is a POST that revalidates the route.

   THE ONE CLIENT THING IN THE FILE IS THE BUSY LABEL, and it changes none of that. `Submit`
   (`components/kit/submit.tsx`) is a client component INSIDE each form rather than around it, so
   this file has no `'use client'` of its own, the markup is still a server render, and before
   the page's scripts run the forms post exactly as they did — there is simply no busy label to show, which
   is right, because the click is then a document navigation the browser reports itself. It landed
   on the owner's test of Story 3.4, finding 1: every control here submitted with the button
   unchanged, because a server component has no hook to read a form's status with.

   THE TWO QUESTIONS USE THE BANNER'S TWO-BUTTON EXCEPTION, the owner's own from his test of story
   2.1 (`components/kit/banner.tsx:9-13`): a banner that ASKS FOR AN ANSWER may carry the Kit's
   32px buttons — a primary for the recommended answer and a secondary for the other. The
   code-injection notice merely TELLS, so it keeps the sentence and one **Got it**.

   B15 IS NOT A BANNER. The frame draws it as its own bordered block with a sky panel inside it,
   an uppercase "What clears this" and a bottom control row above a rule, and that is what is built
   here — from the frame. STORY 7.26 (DW-60) built its control row as drawn (`:1219-1225`): the
   frame's Export theme zip in ink, reading **Download theme** — the ▾ row's name (R-297, the owner,
   2026-11-29: one name everywhere) — a link to the linked project's editor with the download asked,
   absent when no project links the site (one project per site, R-299) and on a phone, where the
   editor never opens (R-298); **Re-check plan**; and at the right **Ship it** GREYED with its
   reason under it (P0-0) — the plan, not Inflozo, is what refuses the ship. `PREVIEW_COPY` in `lib/probe-rule.ts` holds every sentence, so the harness reads
   the app's own words rather than retyping them.

   DW-57 BINDS THE CHIP, NOT THIS FILE (its rule is at the top of `(list)/page.tsx`): the sky
   "Preview-only" chip is on the card's STATE LINE
   beside "Connected" (`page.tsx`), because it is the connection's state and the pills line is
   metadata. These blocks are the card's last child.

   STORY 3.4 PUT FR-C4's OFFER AT THE TOP OF THIS LIST, AND STORY 3.7 TOOK IT AWAY AGAIN — the
   owner's instruction of 2026-09-10. It was a coral `PanelLink` here, the most prominent thing on
   the card; it is now the ⋯ menu's first row, where every other per-site action already lives
   (`site-menu.tsx`). NOTHING ABOUT HOW IT BEHAVES MOVED WITH IT: the same `PanelLink`, the same two
   addresses, the same `BRAND_COPY.offer` and `BRAND_COPY.opening`, and it is still shown only while
   the site has a brand worth offering and still never goes away — "skippable and re-runnable"
   (FR-C4) means skipped and not-yet-taken are one state, so nothing records that it was pressed.
   The card decides that with `hasBrand` and hands `SiteMenu` the boolean.

   THE FOUR PROBE BLOCKS BELOW ARE UNTOUCHED. DW-57 still binds all of them: they are the card's
   LAST child, not a pill on the metadata line and not a word on the state line.

   STORY 7.17 — B16 (`components/routes-fallback.tsx`) IS THE LAST OF THEM, where B15 sits: shown while the site still needs
   its routing (`routes_fallback` set and a file offered), a card and never a Banner (F3). */

export type NoticeSite = {
  id: string
  /** Story 5.20 — the site's name and address, for the member notice's sentence and its Ghost admin link */
  title?: string | null
  url?: string
  capability: 'full' | 'preview_only' | null
  capability_source: string | null
  code_injection_notice_shown_at: string | null
  site_settings: {
    code_injection?: boolean
    portal_button_source?: string
    plan_ask?: boolean
    /** FR-C4, Story 3.4: `unknown`, because `hasBrand` is what decides whether it offers anything. */
    brand?: unknown
    /** Story 5.20 — FR-H6's record of the member switches: `unknown`, because `storedMembers` is its guard. */
    members?: unknown
  } | null
  /** Story 7.17 — why B16 is up (or null), and the file it offers; both server-asserted, read only to draw with */
  routes_fallback?: string | null
  routes_last_offered?: string | null
}

/** The hidden field every one of the four forms carries, and the only input any of them takes. */
const SiteField = ({ id }: { id: string }) => <input type="hidden" name="site_id" value={id} />

/** The Kit's 32px control row, declared once so the Banner's icon centres on it (`banner.tsx`). */
const ROW = 32

/* What the four controls say while their action is in flight (the owner's test, finding 1). Three
   of them write one column and come back, so they say the same thing; Re-check plan calls Ghost
   and is named for what it is doing, because it is the one press here with a wait worth naming. */
const SAVING = 'Saving…'
const RECHECKING = 'Re-checking…'

function Ask({
  children,
  action,
  primary,
  secondary,
  siteId,
}: {
  children: ReactNode
  action: (formData: FormData) => Promise<void>
  primary: { name: string; value: string; label: string }
  secondary: { name: string; value: string; label: string }
  siteId: string
}) {
  return (
    <Banner kind="info" rowHeight={ROW}>
      <span className="flex flex-col gap-2">
        <span className="flex items-center" style={{ minHeight: ROW }}>
          {children}
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {/* TWO FORMS, NOT ONE WITH TWO SUBMIT VALUES: a submit button's `value` is sent only by
              the button that was pressed, which is true in a browser and NOT true of every
              assistive click path — and on a native post the difference is silent. One form per
              answer sends its own hidden field, always. */}
          <form action={action}>
            <SiteField id={siteId} />
            <input type="hidden" name={primary.name} value={primary.value} />
            <Submit busy={SAVING} size={ROW} variant="primary">
              {primary.label}
            </Submit>
          </form>
          <form action={action}>
            <SiteField id={siteId} />
            <input type="hidden" name={secondary.name} value={secondary.value} />
            <Submit busy={SAVING} size={ROW} variant="secondary">
              {secondary.label}
            </Submit>
          </form>
        </span>
      </span>
    </Banner>
  )
}

export function SiteNotices({ site, recheckFailed, project, binding }: {
  site: NoticeSite
  recheckFailed?: boolean
  /** STORY 7.26 — the project that links this site (at most one, R-299), for B15's Download theme */
  project?: { id: string }
  /** STORY 7.30 — FR-I6's checklist of the site's newest live deploy, when it has rows: the card's last block */
  binding?: Binding
}) {
  const settings = site.site_settings ?? {}
  // The notice shows while the FACT is true and the COLUMN is null — one is what Ghost says, the
  // other is what the user said about it, and a re-probe rewrites only the first.
  const injection = settings.code_injection === true && !site.code_injection_notice_shown_at
  const planAsk = settings.plan_ask === true
  const portalAsk = settings.portal_button_source === 'default'
  const preview = site.capability === 'preview_only'
  // STORY 5.20 — R-4's connect warning (FR-H6): the member switches the probe recorded, after connect and on every visit
  // while the fact holds. It TELLS, so it is a sentence and a link — Inflozo never flips the setting (P8, AD-10).
  const name = site.title || (site.url ? hostOf(site.url) : '')
  // one condition for the early return and the draw: the notice needs the site's address for its link
  const url = site.url
  const members = url ? membersNotice(storedMembers(site.site_settings), name) : []
  const routes = isFallback(site.routes_fallback) && typeof site.routes_last_offered === 'string' ? { cause: site.routes_fallback, file: site.routes_last_offered } : null
  // Story 7.30 — the checklist needs the site's address too ("Open Ghost pages")
  const checklist = binding !== undefined && url ? { binding, url } : null
  if (!injection && !planAsk && !portalAsk && !preview && members.length === 0 && routes === null && checklist === null) return null

  return (
    <div className="flex flex-col gap-[10px]">
      {injection ? (
        <Banner kind="info" rowHeight={ROW}>
          <span className="flex flex-col gap-2">
            <span className="flex items-center" style={{ minHeight: ROW }}>
              {INJECTION_COPY.body}
            </span>
            <form action={dismissInjectionNotice}>
              <SiteField id={site.id} />
              <Submit busy={SAVING} size={ROW} variant="secondary">
                {INJECTION_COPY.dismiss}
              </Submit>
            </form>
          </span>
        </Banner>
      ) : null}

      {planAsk ? (
        <Ask
          action={answerPlan}
          siteId={site.id}
          primary={{ name: 'capability', value: 'full', label: PLAN_COPY.full }}
          secondary={{ name: 'capability', value: 'preview_only', label: PLAN_COPY.preview }}
        >
          {PLAN_COPY.body}
        </Ask>
      ) : null}

      {portalAsk ? (
        /* "No, it's off" IS THE PRIMARY (R-215): what cannot be read is assumed off, Ghost's own
           default, so the probe already wrote `false` and the recommended answer is the stored
           assumption — the one that changes nothing. */
        <Ask
          action={answerPortal}
          siteId={site.id}
          primary={{ name: 'portal_button', ...PORTAL_ANSWERS.primary }}
          secondary={{ name: 'portal_button', ...PORTAL_ANSWERS.secondary }}
        >
          {PORTAL_COPY.body}
        </Ask>
      ) : null}

      {preview ? <PreviewOnly siteId={site.id} recheckFailed={recheckFailed} project={project} /> : null}

      {members.length > 0 && url ? (
        <Banner kind="info">
          <span data-members-notice className="flex flex-col gap-[6px]">
            {members.map((sentence) => (
              <span key={sentence}>{sentence}</span>
            ))}
            {/* a new tab, and it says so — the Sites card's own address link, `(list)/page.tsx`'s markup */}
            <a
              href={adminAt(url, 'members')}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-[5px] self-start rounded-sm font-semibold text-sky-text underline underline-offset-2 ${ring}`}
            >
              {PAYWALL_WORDS.adminLink}
              <ExternalLink size={12} className="shrink-0" label="opens in a new tab" />
            </a>
          </span>
        </Banner>
      ) : null}

      {routes === null ? null : <RoutesFallback siteId={site.id} cause={routes.cause} file={routes.file} />}

      {checklist === null ? null : <Checklist binding={checklist.binding} url={checklist.url} />}
    </div>
  )
}

/** STORY 7.30 — B19 ON THE SITE CARD, the card's last block (DW-57), as a native disclosure rather than B16's always-open card (routine
 *  call 6): B19 is 700 wide with a sketch, and a done checklist need not fill every visit. Its summary is the short name and the
 *  progress; it is OPEN while any row is unticked and closed once every one is. The progress is the page's read — a tick made here
 *  shows in it at the next load. */
function Checklist({ binding, url }: { binding: Binding; url: string }) {
  const done = binding.rows.filter((r) => r.done).length
  const open = done < binding.rows.length
  return (
    <details data-template-checklist open={open} className="group flex flex-col gap-[10px]">
      <summary className={`flex cursor-pointer list-none items-center gap-2 rounded-sm text-[13px] font-semibold text-ink [&::-webkit-details-marker]:hidden ${ring}`}>
        <ChevronDown size={12} aria-hidden className="shrink-0 -rotate-90 text-ink-soft transition-transform group-open:rotate-0" />
        {BINDING_WORDS.name}
        <span className="font-normal text-ink-soft">· {BINDING_WORDS.progress(done, binding.rows.length)}</span>
      </summary>
      <div className="mt-[10px]">
        <BindingChecklist binding={binding} siteUrl={url} heading="h3" />
      </div>
    </details>
  )
}

/** B15, from the frame: the sky panel with its glyph, What clears this 1 and 2, and the control row — Download theme, Re-check
 *  plan and the greyed Ship it (Story 7.26). */
function PreviewOnly({ siteId, recheckFailed, project }: { siteId: string; recheckFailed?: boolean; project?: { id: string } }) {
  const door = exportDoor(project)
  const ship = `ship-blocked-${siteId}`
  const blocked = { reason: PREVIEW_COPY.shipBlocked }
  return (
    /* LABELLED BY ITS OWN HEADING, not by the chip's word: `aria-label="Preview-only"` repeated a
       string a screen reader had already announced on the state line and threw away the sentence
       that says WHY, which is the heading two lines down (review, 2026-09-08). */
    <section
      aria-labelledby={`preview-${siteId}`}
      className="flex flex-col gap-[15px] rounded-thumb border border-line bg-paper p-[15px]"
    >
      {/* The frame's sky panel (`:1203`), its info glyph drawn at 15px with the same 1.7 stroke. */}
      <div className="flex gap-[11px] rounded-thumb bg-sky-tint p-[13px_15px]">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden
          className="mt-[2px] shrink-0 text-sky-text"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r="0.6" fill="currentColor" />
        </svg>
        <div className="flex flex-col gap-[6px]">
          <h3 id={`preview-${siteId}`} className="text-ui-dense font-semibold text-sky-text">
            {PREVIEW_COPY.title}
          </h3>
          <p className="text-[12.5px] leading-[1.55] text-sky-text">{PREVIEW_COPY.body}</p>
        </div>
      </div>

      <div className="flex flex-col gap-[9px]">
        <h4 className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-soft">
          {PREVIEW_COPY.clearsTitle}
        </h4>
        {/* NUMBERED IN THE MARKUP, not only in the drawing: the frame's two circled digits are an
            ordered list, so a screen reader hears "1 of 2" rather than a loose paragraph — `role="list"`
            because Safari drops a list's semantics under `list-style: none` (Story 7.17's Review, B16 beside it). */}
        <ol role="list" className="flex list-none flex-col gap-[7px] p-0">
          {PREVIEW_COPY.clears.map((line, index) => (
            <li key={line} className="flex items-start gap-[10px]">
              <span
                aria-hidden
                className="mt-[1px] inline-flex size-[18px] shrink-0 items-center justify-center rounded-full bg-paper-sunk text-[10px] font-semibold text-ink-soft"
              >
                {index + 1}
              </span>
              <span className="text-[12.5px] leading-[1.5] text-ink">{line}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* The frame's control row above its rule (`:1219-1225`), as drawn since Story 7.26 (DW-60): Download theme in ink (R-297) — a
          link to the linked project's editor with the download asked, absent when none links the site and on a phone (R-298:
          `phone:hidden`, the editor's own floor) — then Re-check plan, and at the right the greyed Ship it with its reason under it
          (P0-0: focusable, never `disabled`). */}
      <div className="flex flex-col gap-2 border-t border-line pt-[14px]">
        <div className="flex flex-wrap items-start gap-[10px]">
          {door === null ? null : (
            <a id={`export-zip-${siteId}`} href={door.href} className={`${buttonClasses('primary', 36)} phone:hidden`}>
              {EXPORT_WORDS.row}
            </a>
          )}
          <form action={recheckPlan}>
            <SiteField id={siteId} />
            <Submit busy={RECHECKING} size={36} variant="secondary">
              {PREVIEW_COPY.recheck}
            </Submit>
          </form>
          <span className="ml-auto flex max-w-[260px] flex-col items-end gap-[5px] text-right">
            {/* the frame's greyed fill (`:1223`), spelled whole: a variant's own fill, border and ink beside these would be settled by
                the stylesheet's order, not this list's (Story 7.26's review) */}
            <button type="button" id={ship} {...greyedProps(ship, blocked)} className={`inline-flex h-9 cursor-not-allowed items-center justify-center rounded bg-line px-4 text-ui-dense font-semibold text-ink-soft-aa opacity-45 ${ring}`}>
              {DEPLOY_WORDS.ship}
            </button>
            {reason(ship, blocked)}
          </span>
        </div>
        {recheckFailed ? (
          <p role="status" className="text-helper-caption text-ink-soft">
            {PREVIEW_COPY.recheckFailed}
          </p>
        ) : null}
      </div>
    </section>
  )
}
