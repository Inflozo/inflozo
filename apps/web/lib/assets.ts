import { PICTURE_EXT, RENDITION_KEYS } from '@inflozo/section-runtime/picture'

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

const MB = 1024 * 1024

/** "380 KB", "4.2 MB" — and "0 KB" for nothing at all, never for a little */
export function bytesLabel(bytes: number): string {
  const kb = bytes === 0 ? 0 : Math.max(1, Math.round(bytes / 1024))
  return kb < 1024 ? `${kb} KB` : `${Math.round((bytes / MB) * 10) / 10} MB`
}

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
  // the page's own: the list it could not read
  unread: "We couldn't load your images just now. Try again in a moment.",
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
