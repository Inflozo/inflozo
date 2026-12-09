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

/** STORY 8.5 (R-329) — how long Copy URL's link lets anyone open the image: the one signed URL that is not short-lived (AD-32's note) */
export const SHARE_LINK_DAYS = 7

/** STORY 8.5 — how much of an image's hash its every address carries (`&hash=`), so a replaced file is a new address: the tile's, the
 *  picker's, S10d's and the canvas's (`canvasAssets`). The canvas route lets a browser keep its redirect for minutes, and an `<img>` whose
 *  `src` did not change is not fetched again. The bundled name's 16 (`compile.ts`), for the same reason. */
export const hashParam = (hash: string | undefined) => (hash ? `&hash=${hash.slice(0, 16)}` : '')
/** An image of the customer's own, or a sample (no hash), at a width the route serves */
export const pictureAt = (pictures: string, { id, hash }: { id: string; hash?: string }, w: 400 | 800) => `${pictures}?image=${id}&w=${w}${hashParam(hash)}`

/* ───────── STORY 7.29 — THE IDS AN IMAGE PROP HOLDS, moved here from `lib/canvas.ts` at Story 8.4: the Assets page, the editor's save
   (`server/asset-usage.ts`) and the compile's read all need them, and `canvas.ts` brings both emitters with it (`picture.ts`' note).
   `canvas.ts` re-exports the two the editor imports from it. */

/** An id an upload makes: a lowercase UUID. A pool picture's name (`feature-03`), or an uppercase id, is none. */
const IMAGE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const isImageId = (v: unknown): v is string => typeof v === 'string' && IMAGE_ID.test(v)

/** STORY 7.29 — every image id anywhere in a section's content: the ids an owner's image prop can hold (an upload's) */
export const imagesIn = (v: unknown): string[] =>
  isImageId(v) ? [v] : v !== null && typeof v === 'object' ? Object.values(v).flatMap(imagesIn) : []
/** …and every one the docs name, once each. STORY 8.4 — the usage index's scan (AD-27): EVERY section, hidden ones too, so it counts on
 *  the safe side — a hidden section's image comes back with the section. The compile's block reads only the visible sections' declared
 *  image props (`pictureIdsIn`): the two differ on purpose. */
export const imagesNamed = (docs: Readonly<Record<string, { instances: readonly { content?: unknown }[] }>>): string[] =>
  [...new Set(Object.values(docs).flatMap((d) => d.instances.flatMap((i) => imagesIn(i.content))))]

/** STORY 8.4 — the sections of these docs whose content names `id`, by the name Layers shows them under: S10c's list, read from the
 *  stored docs by the server and from this browser's own copy by the delete window, by this one rule */
export const sectionsNaming = (docs: Readonly<Record<string, { instances: readonly { content?: unknown; layerName?: string }[] }>>, id: string): string[] =>
  [...new Set(Object.values(docs).flatMap((d) => d.instances.filter((i) => imagesIn(i.content).includes(id)).map((i) => i.layerName?.trim() || ASSET_WORDS.section)))]

/** STORY 7.29's folder guard, named at Story 8.4: an object in its owner's own folder, and nothing that could climb out of it. The
 *  compile reads by it, and a delete removes by it. */
export const inFolder = (userId: string, object: unknown): object is string =>
  typeof object === 'string' && object.startsWith(`${userId}/`) && !object.split('/').some((part) => part === '' || part === '.' || part === '..')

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

/** STORY 8.5 — the customer's own file, as the row keeps it (`source_mime`, which the migration checks against these four) */
export const SOURCE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'] as const
export type SourceMime = (typeof SOURCE_MIMES)[number]
/** …a file's, by its type or its name; null for one that is none of the four */
export function sourceMime(file: { name: string; type: string }): SourceMime | null {
  const type = file.type || (BY_NAME[file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase()] ?? '')
  return Object.hasOwn(ACCEPTED, type) ? (type as SourceMime) : null
}

export function kindOf(file: { name: string; type: string }): 'raster' | 'svg' | null {
  const type = sourceMime(file)
  return type === null ? null : (ACCEPTED[type] as 'raster' | 'svg')
}

/** STORY 8.5 — a type as S10d names it: "WebP", and "optimized from JPG" */
const LABELS: Readonly<Record<string, string>> = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP', 'image/svg+xml': 'SVG', 'image/gif': 'GIF' }
export const sourceLabel = (mime: string): string => LABELS[mime] ?? mime

/** STORY 8.5 — Download's file: the name's stem and the type it is stored as, `harbour.jpg` as a WebP is `harbour.webp`. A name with no
 *  stem (`.jpg`) or none at all keeps what it has. */
export function downloadName(name: string, mime: string): string {
  const dot = name.lastIndexOf('.')
  return `${dot > 0 ? name.slice(0, dot) : name}.${PICTURE_EXT[mime] ?? 'bin'}`
}

/** STORY 8.5 — a day as S10d writes it, "Dec 9, 2026", in the viewer's own zone */
export const dayLabel = (at: string, timeZone?: string): string =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...(timeZone === undefined ? {} : { timeZone }) }).format(new Date(at))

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

/** STORY 8.5 — the size before Inflozo made it smaller, struck beside the size now, as the toast says it (one rule for both, R-170):
 *  null where it did not become smaller, or reads the same */
export const shrunkFrom = (from: number, to: number): string | null => (from > to && bytesLabel(from) !== bytesLabel(to) ? bytesLabel(from) : null)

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
  // Story 8.4 — where an image is used (S10a's chip), and its delete (S10c). Serious: no jokes on this surface (Appendix H)
  options: (name: string) => `Options for ${name}`,
  delete: 'Delete',
  used: (n: number) => (n === 1 ? 'Used in 1 project' : `Used in ${n} projects`),
  deleteTitle: (name: string) => `Delete ${name}?`,
  checking: 'Checking where this image is used…',
  inUse: (n: number) => `This image is used in ${n === 1 ? '1 project' : `${n} projects`}. Those spots will show an empty placeholder until you replace it. This can't be undone.`,
  unused: "This image isn't used in any project. This can't be undone.",
  unchecked: "We couldn't check where this image is used, so it can't be deleted just now. Try again in a moment.",
  cancel: 'Cancel',
  deleteImage: 'Delete image',
  deleting: 'Deleting…',
  deleted: (name: string) => `${name} is deleted.`,
  notDeleted: (name: string) => `We couldn't delete ${name} just now. Try again in a moment.`,
  signedOutDelete: "You're signed out. Sign in again to delete images.",
  // a section Layers names nothing, in S10c's list
  section: 'Section',
  // Story 8.5 — S10d, an image's details. R-330: its button is "Replace file"; the editor's image row keeps `replace`
  details: (name: string) => `Details of ${name}`,
  detailsItem: 'Details',
  format: 'Format',
  // read before the size struck through, which a screen reader does not say is struck
  was: 'was',
  size: 'Size',
  dimensions: 'Dimensions',
  uploaded: 'Uploaded',
  optimizedFrom: (label: string) => `optimized from ${label}`,
  replacedOn: (day: string) => `replaced ${day}`,
  unreadDetails: "We couldn't load this image's details just now.",
  notUsed: 'Not used in any project yet.',
  usageUnread: "We couldn't check where this image is used just now.",
  rename: (name: string) => `Rename ${name}`,
  saving: 'Saving…',
  renamed: (name: string) => `Renamed to ${name}.`,
  notRenamed: "We couldn't rename this image just now. Try again in a moment.",
  signedOutRename: "You're signed out. Sign in again to rename images.",
  copyUrl: 'Copy URL',
  download: 'Download',
  replaceFile: 'Replace file',
  close: 'Close',
  copying: 'Copying…',
  copied: (days: number) => `Copied. Anyone with this URL can see the image for ${days} days.`,
  copyHere: 'Copy the URL from here.',
  linkLabel: 'Image URL',
  notCopied: "We couldn't make a URL for this image just now. Try again in a moment.",
  signedOutCopy: "You're signed out. Sign in again to copy image URLs.",
  replacing: 'Replacing…',
  replaced: (name: string) => `${name} is replaced. Your projects show the new image now, and your live sites after their next ship.`,
  same: (file: string) => `${file} is the file this image already has, so nothing changed.`,
  alreadyAs: (file: string, other: string) => `${file} is already in your library, as ${other}.`,
  // the growth it needs rounded UP and what is left DOWN, as `noRoom`
  noRoomMore: (file: string, more: number, left: number) => `${file} needs ${sized(more, Math.ceil)} more, and you have ${sized(left, Math.floor)} left.`,
  notReplaced: (name: string) => `We couldn't replace ${name} just now. Try again in a moment.`,
  signedOutReplace: "You're signed out. Sign in again to replace images.",
  gone: (name: string) => `${name} was deleted.`,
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
  const sum = (key: 'from' | 'to') => done.reduce((n, d) => n + d[key], 0)
  const was = shrunkFrom(sum('from'), sum('to'))
  const images = `${done.length} images`
  if (was === null) return { words: `Uploaded ${done.length === 1 ? done[0]?.name : images}`, sizes: null }
  return { words: done.length === 1 ? 'Optimized:' : `Optimized ${images}:`, sizes: `${was} → ${bytesLabel(sum('to'))}` }
}
