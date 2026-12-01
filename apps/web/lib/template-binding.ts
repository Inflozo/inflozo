import { CUSTOM_TARGET_RE } from '@inflozo/library'
import { ghostLabel } from '@inflozo/section-runtime/routes'
import { isUuid } from './editor.ts'
import { z } from './zod.ts'

/**
 * STORY 7.30 — FR-I6's POST-DEPLOY TEMPLATE CHECKLIST, ITS PURE HALF. A designed custom template compiles to `custom-{name}.hbs`;
 * one no route names reaches a page only when someone picks it from the Template dropdown in Ghost's page editor, and Ghost never
 * tells us which template a page picked. So the product hands the user a checklist they tick themselves, and never claims a
 * binding is done.
 *
 * What this file decides, and nothing else does:
 *   - which shipped files go on the checklist (`checklistFiles`, R-312: the `custom-*.hbs` no route names) and which the deploy
 *     records as emitted (`emittedOf`, every `custom-*.hbs`, routed ones included — the sketch lists them, as Ghost's dropdown does);
 *   - each row's label (`ghostLabel`, gscan's `generateName`: the dropdown's own word), the sketch's options (`offered`) and the
 *     rows' order (the compile's);
 *   - whether the Live ending draws the card (`showOnLive`, R-313: only while a row is unticked);
 *   - whether `prune-artifacts`' fourth pass owes its one nudge (`nudgeDue`), and the nudge's payload (`bindingNudgeData`, AD-25);
 *   - every sentence (`BINDING_WORDS`, R-170).
 * The writes are `server/deploy/deploy-io.ts`' (the rows, at the stored artefact), `(editor)/actions.ts`' (`markBinding`,
 * `sawBinding`) and the cron's (the nudge). B19 is `components/binding-checklist.tsx`.
 */

/** One checklist row as every host draws it */
export type BindingRow = { file: string; label: string; done: boolean }
/** A live deploy's checklist: its id (what a tick and the "opened" stamp name), its rows in compile order, and the sketch's options */
export type Binding = { deployId: string; rows: BindingRow[]; offered: string[] }

/** "A", "A and B", "A, B and C" — the frame's own list, no serial comma */
export const andList = (items: readonly string[]): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

export const BINDING_WORDS = {
  /** the short name: the switcher row, the site card's disclosure and the notification (R-170) */
  name: 'Template checklist',
  title: 'Point a Ghost page at each template',
  designed: 'You designed',
  pickEach: (n: number) =>
    `Ghost lets you pick ${n === 1 ? 'it' : 'each one'} on a page from its Template dropdown — so the last step happens in Ghost, not here.`,
  intro: (labels: readonly string[]) => `You designed ${andList(labels)}. ${BINDING_WORDS.pickEach(labels.length)}`,
  step1: 'Ship this template. It arrives in Ghost as a page template.',
  shownAs: 'Ghost shows it as',
  step2Lead: 'In Ghost, open a page, open its Settings, and pick',
  step2Tail: 'from the Template dropdown.',
  step2: (label: string) => `${BINDING_WORDS.step2Lead} ${label} ${BINDING_WORDS.step2Tail}`,
  step3: "That's it — Ghost remembers your choice on that page, even if you rename or re-slug it later.",
  cantSee: "We can't see whether you did this",
  cantSeeWhy: "Ghost doesn't tell us which template a page picked, so tick it off yourself when it's done.",
  sketchHeading: 'WHAT YOU WILL SEE IN GHOST',
  sketchBar: 'Ghost · Page settings',
  sketchField: 'Template',
  sketchDefault: 'Default',
  sketchNote: 'Every template we ship is listed here by the name we give it.',
  /** the sketch's name for a screen reader: the dropdown and its options */
  sketchSaid: (options: readonly string[], chosen: string) =>
    `A sketch of Ghost's page settings: the Template dropdown open, offering ${andList(options)}, with ${chosen} chosen.`,
  footer: 'We cannot create the Ghost page for you — page content belongs to your writers.',
  open: 'Open Ghost pages',
  newTab: '(opens in a new tab)',
  close: 'Close',
  progress: (done: number, n: number) => `${done} of ${n} done`,
  /** the switcher's amber count, said: the digit is the rows still unticked, so the words count the same thing (CARD_WORDS.count's way) */
  left: (n: number) => `${n} left to tick`,
  saveFailed: "That tick didn't save. Try again.",
  nudgeTitle: (host: string) => `One step left on ${host}`,
  /** the notification names the checklist by its one short name, as the switcher row and the site card do (R-170; the review,
   *  2026-12-01 — the spec's Always line) */
  nudgeBody: (labels: readonly string[]) =>
    `Pick ${andList(labels)} from the Template dropdown in Ghost. We can't see whether you did this, so tick each one off in your ${BINDING_WORDS.name}.`,
} as const

/** Every `custom-*.hbs` a theme ships, in the compile's order — `deploys.emitted_custom_templates` */
export const emittedOf = (templates: readonly string[]): string[] => templates.filter((f) => CUSTOM_TARGET_RE.test(f))

/** R-312 — the checklist's files: every shipped `custom-*.hbs` no route names (a routed one is shown at its address by Ghost
 *  itself, and nobody picks it), in the compile's order */
export const checklistFiles = (templates: readonly string[], routed: readonly string[]): string[] =>
  emittedOf(templates).filter((f) => !routed.includes(f))

/** The stored rows as every host draws them: Ghost's label, ticked or not, in the deploy's emitted order (a file the deploy did
 *  not record sorts last, by name) */
export function bindingRows(rows: readonly { filename: string; marked_done_at: string | null }[], emitted: readonly string[]): BindingRow[] {
  const at = (f: string) => (emitted.includes(f) ? emitted.indexOf(f) : emitted.length)
  return [...rows]
    .filter((r) => CUSTOM_TARGET_RE.test(r.filename))
    .sort((a, b) => at(a.filename) - at(b.filename) || a.filename.localeCompare(b.filename))
    .map((r) => ({ file: r.filename, label: ghostLabel(r.filename), done: r.marked_done_at !== null }))
}

/** The sketch's options, as Ghost's dropdown lists them: Default, then every emitted template's label (routed ones too), A–Z */
export const offered = (emitted: readonly string[]): string[] =>
  [BINDING_WORDS.sketchDefault, ...emittedOf(emitted).map(ghostLabel).sort((a, b) => a.localeCompare(b))]

/** A deploy's checklist from its stored rows, or null when it has none — no card, no switcher row, no disclosure */
export function bindingOf(deployId: string, emitted: readonly string[] | null | undefined, rows: readonly { filename: string; marked_done_at: string | null }[] | null | undefined): Binding | null {
  const drawn = bindingRows(rows ?? [], emitted ?? [])
  return drawn.length === 0 ? null : { deployId, rows: drawn, offered: offered(emitted ?? []) }
}

/** R-313 — the Live ending draws the card only while a row is unticked (a deploy that ticked everything before ends clean) */
export const showOnLive = (rows: readonly BindingRow[]): boolean => rows.some((r) => !r.done)

/** How long after `activated_at` an unopened, unticked checklist is nudged — a nightly pass lands it a day or two after */
export const NUDGE_AFTER_MS = 86_400_000

/** One candidate the fourth pass re-reads before it claims: the deploy's stamps and clock, whether it is still the site's newest
 *  live deploy, and its rows */
export type NudgeCandidate = {
  activatedAt: string | null
  openedAt: string | null
  nudgedAt: string | null
  newestLive: boolean
  rows: readonly { done: boolean }[]
}

/** The one nudge is owed when the deploy is the site's newest live one, live for a day, its checklist never drawn in front of the
 *  user, never nudged, and some row still unticked */
export function nudgeDue(c: NudgeCandidate, now: number): boolean {
  const live = c.activatedAt === null ? Number.NaN : Date.parse(c.activatedAt)
  return c.newestLive && c.openedAt === null && c.nudgedAt === null && c.rows.some((r) => !r.done) && Number.isFinite(live) && now - live >= NUDGE_AFTER_MS
}

/** AD-25: THE NUDGE'S PAYLOAD (kind `deploy`, no new enum value), declared beside its words for E13's reader (Story 13.4) and
 *  parsed before the insert. Ids only — the title and body carry the words */
export const bindingNudgeData = z.object({
  event: z.literal('template_binding'),
  deploy_id: z.uuid(),
  site_id: z.uuid(),
  project_id: z.uuid(),
})
export type BindingNudgeData = z.infer<typeof bindingNudgeData>

/* ── the two writes' rules, over an injected io (7.18b's `switchWith` shape) — `(editor)/actions.ts` holds only the reads and writes ── */

type Log = (message: string, fields: Record<string, string | number | undefined>) => void

/** `markBinding`'s world: every read and write on the CALLER'S OWN session, so RLS and the column grant decide what exists */
export type MarkIo = {
  /** the deploy's site; null when it cannot be read — another account's (RLS answers no row), gone, or a failed read */
  siteOf: (deployId: string) => Promise<string | null>
  /** every deploy to that site carrying a row for `file`; null when the read failed */
  carried: (siteId: string, file: string) => Promise<string[] | null>
  /** `marked_done_at = at` on the user's rows for `file` on those deploys: how many changed, or null on an error */
  mark: (a: { userId: string; file: string; deployIds: readonly string[]; at: string | null }) => Promise<number | null>
  now: () => Date
  log: Log
}

/** A TICK FOLLOWS THE SITE (R-313): Ghost keeps a page's template choice by filename across theme swaps, so the stamp — or its
 *  clearing — is written on the user's row for that file on EVERY deploy to the deploy's site, an older one included, so a Roll back
 *  or a Re-activate reads the same tick. Input is checked before anything is read. Ok when a row changed */
export async function markWith(io: MarkIo, user: { id: string }, a: { deployId: string; file: string; done: boolean }): Promise<{ ok: boolean }> {
  if (typeof a?.deployId !== 'string' || !isUuid(a.deployId) || typeof a.file !== 'string' || !CUSTOM_TARGET_RE.test(a.file) || typeof a.done !== 'boolean') return { ok: false }
  const site = await io.siteOf(a.deployId)
  if (site === null) return { ok: false }
  const ids = await io.carried(site, a.file)
  if (ids === null) {
    io.log('binding: the checklist rows could not be read', { deploy: a.deployId })
    return { ok: false }
  }
  // the deploy the card named must itself hold a row for the file (the review, 2026-12-01): otherwise a call would answer ok over
  // its siblings' rows while the one it named stayed as it was
  if (!ids.includes(a.deployId)) return { ok: false }
  const changed = await io.mark({ userId: user.id, file: a.file, deployIds: [...new Set(ids)], at: a.done ? io.now().toISOString() : null })
  if (changed === null || changed === 0) {
    io.log('binding: the checklist tick was not written', { deploy: a.deployId, changed: changed ?? 'error' })
    return { ok: false }
  }
  return { ok: true }
}

/** `sawBinding`'s world: the stamp is the service role's (the column is server-written, AD-8) filtered to the user; the
 *  ownership read is the caller's own session */
export type SawIo = {
  /** `binding_opened_at = at` on the user's deploy where it is null: how many changed, or null on an error */
  stamp: (a: { deployId: string; userId: string; at: string }) => Promise<number | null>
  /** is the deploy the caller's (RLS answers no row for another account's) */
  owns: (deployId: string) => Promise<boolean>
  now: () => Date
  log: Log
}

/** "OPENED" IS THE CARD DRAWN IN FRONT OF THE USER: stamped where null, so a second mount never moves it; true when stamped now
 *  or already stamped on the caller's own deploy, false for another account's or a failure (logged, never shown) */
export async function sawWith(io: SawIo, user: { id: string }, deployId: string): Promise<{ ok: boolean }> {
  if (typeof deployId !== 'string' || !isUuid(deployId)) return { ok: false }
  const changed = await io.stamp({ deployId, userId: user.id, at: io.now().toISOString() })
  if (changed === null) {
    io.log('binding: the checklist was not stamped opened', { deploy: deployId })
    return { ok: false }
  }
  if (changed > 0) return { ok: true }
  return { ok: await io.owns(deployId) }
}
