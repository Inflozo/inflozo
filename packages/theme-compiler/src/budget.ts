// STORY 7.29 (FR-J3, R-310, DW-108) — THE THEME-SIZE BUDGET: one table and one judge. Core (AD-1): pure, no builtin, no clock.
//
// `THEME_BUDGET` is the owner's ruled table (R-310, 2026-12-01): 90% of the lowest limit observed on the path in each
// dimension, whole MiB down — the zip under our own store's 50 MiB `fileSizeLimit` (Story 7.22), one file and all files
// unpacked under the drift reader's 256 MiB (`LIVE_MAX_BYTES`), each far under Ghost 6.58.0's 1 GiB / 512 MiB / 4 GiB. A later
// change touches only this table (the spec's Design Notes § Ruled values; MEASUREMENTS §94 records what was probed).
//
// `themeBudget` is the ONLY judge, and both doors ask it: the deploy and the export over the zip they would store, and the
// shell's guard before any picture is downloaded (each picture's original once per file as the zip's size, no file — R-311). The app says the verdict
// in its own words (`lib/deploy.ts`' `budgetFinding`).

import type { CompiledTheme } from './compile.ts'

const MIB = 1024 * 1024

/** R-310 — the most a theme may weigh, in bytes: the zip, one file unpacked, and every file unpacked */
export const THEME_BUDGET = { zip: 45 * MIB, entry: 230 * MIB, unpacked: 230 * MIB } as const

/** One of what takes the room, largest first: an image by its `display_name` (and the template file that first places it), the
 *  inline icons, the fonts, or everything else */
export type BudgetPart = { kind: 'image' | 'icons' | 'fonts' | 'other'; bytes: number; name?: string; file?: string }

/** Over a limit: which, the size against it, the file when one file is over (with its image's name when it is one), and at most
 *  five parts, largest first */
export type BudgetVerdict = {
  over: 'zip' | 'entry' | 'unpacked'
  size: number
  limit: number
  file?: string
  name?: string
  top: readonly BudgetPart[]
}

const utf8 = new TextEncoder()
const sizeOf = (v: string | Uint8Array): number => (typeof v === 'string' ? utf8.encode(v).length : v.length)

/** THE JUDGE: null when the theme is inside every limit, else the first limit it passes — the zip, then one file, then all files
 *  unpacked. `files` are the compiled files (each unpacked as the zip would hold it), `zipBytes` the zip's length. */
export function themeBudget(
  files: Readonly<Record<string, string | Uint8Array>>,
  zipBytes: number,
  record: Pick<CompiledTheme, 'pictures' | 'iconBytes'>,
): BudgetVerdict | null {
  const sizes = Object.entries(files).map(([path, v]) => [path, sizeOf(v)] as const)
  const unpacked = sizes.reduce((n, [, b]) => n + b, 0)
  const biggest = sizes.reduce<readonly [string, number] | null>((a, e) => (a === null || e[1] > a[1] ? e : a), null)
  const over: Omit<BudgetVerdict, 'top'> | null =
    zipBytes > THEME_BUDGET.zip ? { over: 'zip', size: zipBytes, limit: THEME_BUDGET.zip }
    : biggest !== null && biggest[1] > THEME_BUDGET.entry ? { over: 'entry', size: biggest[1], limit: THEME_BUDGET.entry, file: biggest[0] }
    : unpacked > THEME_BUDGET.unpacked ? { over: 'unpacked', size: unpacked, limit: THEME_BUDGET.unpacked }
    : null
  if (over === null) return null
  const pictures = Object.values(record.pictures)
  const owner = over.file === undefined ? undefined : pictures.find((p) => p.files.includes(over.file as string))
  const images: BudgetPart[] = pictures.map((p) => ({ kind: 'image', bytes: p.bytes, name: p.name, ...(p.templates[0] === undefined ? {} : { file: p.templates[0] }) }))
  const fonts = sizes.filter(([path]) => path.startsWith('assets/fonts/')).reduce((n, [, b]) => n + b, 0)
  const rest = unpacked - images.reduce((n, p) => n + p.bytes, 0) - fonts - record.iconBytes
  const parts: BudgetPart[] = [...images, { kind: 'icons', bytes: record.iconBytes }, { kind: 'fonts', bytes: fonts }, { kind: 'other', bytes: rest }]
  const top = parts
    .filter((p) => p.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 5)
  return { ...over, ...(owner === undefined ? {} : { name: owner.name }), top }
}
