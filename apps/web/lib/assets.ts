import { PICTURE_EXT, RENDITION_KEYS } from '@inflozo/section-runtime/picture'
import { storageLabel, type Room } from './plan.ts'

/**
 * STORY 8.1 — THE IMAGE LIBRARY'S PURE HALF: what an upload may be, the sizes it is made in, the names its objects take, and
 * every word the page says about it. No DOM, no network and no React, so `assets.test.ts` runs it at each edge; the browser
 * (`lib/prepare-image.ts`), the page and the server's check (`server/asset-upload.ts`) all read the one answer from here.
 */

/** The file input the page draws and the shell's Upload button opens, by id, as `NEW_PROJECT_DIALOG` is */
export const ASSET_FILES = 'asset-files'

/** FR-K2's cap on the long edge, and the encoder's quality */
export const MAX_EDGE = 2400
export const QUALITY = 0.82

/** NFR-3's upload limit: images an account may add in an hour */
export const UPLOADS_PER_HOUR = 300

/** STORY 8.3 — files older than this are no upload's: `done` refuses them, so no row can come to name a file the nightly pass is about
 *  to take (`artifact-sweep.ts`' `DEAD_AFTER_MS`, a day, which `artifact-sweep.test.ts` holds this under). A signed upload link lives 2 hours
 *  (executed at Story 8.3's Review: a link the service role signed on production carries a token whose `exp − iat` is 7200 s). */
export const STALE_UPLOAD_MS = 12 * 60 * 60 * 1000

/** Images asked for by their ids in one call (Story 8.2): an address is only so long */
export const IDS_AT_ONCE = 100

/** How long a call, an encoder, or an upload whose bytes have stopped moving may say nothing before its file is given up on */
export const QUIET_MS = 120_000

/** What is stored: every raster becomes a WebP, and an SVG stays one */
export const STORED_MIMES = ['image/webp', 'image/svg+xml'] as const
export type StoredMime = (typeof STORED_MIMES)[number]

/** What may be chosen, by the type the browser gives a file — or by its name, where it gives none (some systems know no WebP) */
const ACCEPTED: Readonly<Record<string, 'raster' | 'svg'>> = { 'image/jpeg': 'raster', 'image/png': 'raster', 'image/webp': 'raster', 'image/svg+xml': 'svg' }
const BY_NAME: Readonly<Record<string, string>> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' }

/** The file window's filter */
export const ACCEPT = Object.keys(ACCEPTED).join(',')

export function kindOf(file: { name: string; type: string }): 'raster' | 'svg' | null {
  const type = file.type || (BY_NAME[file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase()] ?? '')
  return Object.hasOwn(ACCEPTED, type) ? (ACCEPTED[type] as 'raster' | 'svg') : null
}

/** The size an image is stored at: inside `MAX_EDGE`, its shape kept, never enlarged */
export function fit(w: number, h: number): { w: number; h: number } {
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h))
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) }
}

/** AD-12's fixed widths that are narrower than the stored image, widest first: the order the canvas steps down in */
export const renditionWidths = (w: number): number[] => RENDITION_KEYS.map(Number).filter((k) => k < w).reverse()

/** The object each rendition key is stored as, inside the upload's own folder — `original.webp`, `800.webp`. An SVG is one file. */
export function objectNames(mime: StoredMime, w: number | null): Record<string, string> {
  const keys = mime === 'image/svg+xml' || w === null ? [] : renditionWidths(w)
  return Object.fromEntries(['original', ...keys].map((key) => [key, `${key}.${PICTURE_EXT[mime]}`]))
}

/* ───────── STORY 8.2 — FINDING AN IMAGE: the search, the filter and the sort, over images already in hand. */

/** What the filter and the sort read, and no more: the page's tiles and the picker's are both one */
type Findable = { display_name: string; bytes: number; mime: string }

export const ASSET_TYPES = ['all', 'photos', 'logos'] as const
export type AssetType = (typeof ASSET_TYPES)[number]
export const ASSET_SORTS = ['newest', 'name', 'size'] as const
export type AssetSort = (typeof ASSET_SORTS)[number]

/** R-327: Logos is every SVG, and any image with the word "logo" in its name; Photos is the rest, so an image is in exactly one. A
 *  word starts at a capital too (`AcmeLogo.png`, `NASALogo.png`), and never inside another (`catalogo.jpg`). */
export const isLogo = ({ mime, display_name }: Pick<Findable, 'mime' | 'display_name'>): boolean =>
  mime === 'image/svg+xml' || /Logos?(?!\p{Ll})/u.test(display_name) || /(?<!\p{L})logos?(?!\p{L})/iu.test(display_name.replace(/(\p{Ll})(?=\p{Lu})/gu, '$1 '))

/** The images to draw, of those in hand, which come newest first. `q` is what was searched for: in the name, in any case. */
export function findImages<T extends Findable>(images: readonly T[], { q = '', type = 'all', sort = 'newest' }: { q?: string; type?: AssetType; sort?: AssetSort }): T[] {
  // a Mac hands a file's name over with its accents apart from their letters, and a keyboard types them together
  const plain = (s: string) => s.normalize('NFC').toLowerCase()
  const needle = plain(q.trim())
  const found = images.filter((i) => plain(i.display_name).includes(needle) && (type === 'all' || isLogo(i) === (type === 'logos')))
  // `img2` before `img10`
  if (sort === 'name') found.sort((a, b) => a.display_name.localeCompare(b.display_name, 'en', { numeric: true }))
  if (sort === 'size') found.sort((a, b) => b.bytes - a.bytes)
  return found
}

/** What is said where a search or a filter finds nothing */
export function noneFound(q: string, type: AssetType): string {
  const what = type === 'all' ? 'images' : type
  return q.trim() === '' ? `No ${what} yet.` : `No ${what} match “${q.trim()}”.`
}

const MB = 1024 * 1024

/** A size, rounded the way the sentence it is in needs (Story 8.3) */
function sized(bytes: number, round: (n: number) => number): string {
  const kb = round(bytes / 1024)
  if (kb < 1024) return `${kb} KB`
  const tenths = (unit: number) => round((bytes / unit) * 10) / 10
  return tenths(MB) < 1024 ? `${tenths(MB)} MB` : `${tenths(MB * 1024)} GB`
}

/** "380 KB", "4.2 MB" — and "0 KB" for nothing at all, never for a little */
export const bytesLabel = (bytes: number): string => sized(bytes, bytes < 1024 ? Math.ceil : Math.round)

/** STORY 8.3 — the meter's number, "48 MB". Rounded DOWN, so it never reads as the limit while there is room. */
export const usedLabel = ({ used }: Room): string => (used < 1024 ? '0 MB' : sized(used, Math.floor))
/** "48 MB of 100 MB" */
export const spaceLabel = (room: Room): string => `${usedLabel(room)} of ${storageLabel(room.plan)}`

/** "380 KB · WebP": an image of the customer's own, or a sample, which is an SVG */
export const imageMeta = ({ bytes, mime }: { bytes: number; mime: string }) => `${bytesLabel(bytes)} · ${mime === 'image/svg+xml' ? 'SVG' : 'WebP'}`

/** ONE LIST, so every place says a thing one way (R-170). "image", never "picture". */
export const ASSET_WORDS = {
  upload: 'Upload',
  choose: 'Choose files',
  drop: "Drop images — we'll optimize them ✨",
  types: (capMb: number) => `JPG, PNG, SVG or WebP · up to ${capMb} MB each`,
  tradeOff: "Images are optimized (WebP, max 2400 px); originals aren't stored",
  waiting: 'Waiting…',
  optimizing: 'Optimizing…',
  count: (sent: number, total: number) => `${bytesLabel(sent)} of ${bytesLabel(total)}`,
  view: 'View',
  tryAgain: 'Try again',
  tryingAgain: 'Trying again…',
  dismiss: (name: string) => `Dismiss ${name}`,
  // announced, never drawn
  isOptimizing: (name: string) => `Optimizing ${name}…`,
  isUploading: (name: string) => `Uploading ${name}…`,
  isUploaded: (name: string) => `${name} is uploaded.`,
  // a file's outcome, on its own line
  wrongType: (name: string) => `${name} isn't a JPG, PNG, SVG or WebP.`,
  // rounded UP, so a file just over the cap never reads as the cap itself
  tooBig: (name: string, bytes: number, capMb: number) => `${name} is ${Math.ceil((bytes / MB) * 10) / 10} MB. Images can be up to ${capMb} MB each.`,
  damaged: (name: string) => `We couldn't read ${name}. The file may be damaged.`,
  unoptimized: (name: string) => `We couldn't optimize ${name} in this browser, so it wasn't uploaded.`,
  failed: (name: string) => `${name} didn't upload.`,
  already: (name: string) => `${name} is already in your library.`,
  lost: (name: string) => `${name} is uploaded. We removed parts that could run as code, so check it looks right.`,
  signedOut: "You're signed out. Sign in again to upload.",
  tooMany: "That's a lot of images at once. Try again in an hour.",
  // Story 8.3 — the space: the meter's name, a file that has none, and what the upgrade card says under the plan's own sentence
  meter: 'Asset storage',
  // what it needs rounded UP and what is left DOWN, so the two never read as if it fitted
  noRoom: (name: string, needs: number, left: number) => `${name} needs ${sized(needs, Math.ceil)}, and you have ${sized(left, Math.floor)} left.`,
  full: (name: string) => `${name} wasn't uploaded. Your library is full.`,
  kept: 'Your images stay exactly as they are.',
  uploadsOff: 'Your library is full, so uploads are off. Your images stay exactly as they are.',
  // the list that could not be read
  unread: "We couldn't load your images just now. Try again in a moment.",
  // Story 8.2 — finding one
  filter: 'Show',
  type: (type: AssetType, all: number) => (type === 'all' ? `All · ${all}` : type === 'photos' ? 'Photos' : 'Logos'),
  sort: 'Sort',
  sorts: { newest: 'Newest', name: 'Name', size: 'Size' },
  found: (n: number) => (n === 1 ? '1 image' : `${n} images`),
  // …and the editor's Image Picker
  images: 'Images',
  search: 'Search assets',
  loading: 'Loading images…',
  none: 'No images yet. The ones you upload collect here.',
  dropOne: "Drop an image — we'll optimize it ✨",
  remove: 'Remove image',
  unseen: "You're signed out. Sign in again to see your images.",
  noImage: 'No image',
  sample: 'Sample image',
  chooseOne: 'Choose',
  replace: 'Replace',
} as const

/** What stops a file before anything is read or sent, as the sentence its line says; null when nothing does */
export function refusal(file: { name: string; type: string; size: number }, capMb: number): string | null {
  if (kindOf(file) === null) return ASSET_WORDS.wrongType(file.name)
  if (file.size > capMb * MB) return ASSET_WORDS.tooBig(file.name, file.size, capMb)
  if (file.size === 0) return ASSET_WORDS.damaged(file.name)
  return null
}

/** The toast, for everything one run of the queue uploaded. `sizes` is null where nothing became smaller. */
export function toastOf(done: readonly { name: string; from: number; to: number }[]): { words: string; sizes: string | null } {
  const sum = (key: 'from' | 'to') => bytesLabel(done.reduce((n, d) => n + d[key], 0))
  const smaller = done.reduce((n, d) => n + d.to - d.from, 0) < 0 && sum('from') !== sum('to')
  const images = `${done.length} images`
  if (!smaller) return { words: `Uploaded ${done.length === 1 ? done[0]?.name : images}`, sizes: null }
  return { words: done.length === 1 ? 'Optimized:' : `Optimized ${images}:`, sizes: `${sum('from')} → ${sum('to')}` }
}
