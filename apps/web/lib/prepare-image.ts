import type { DOMPurify } from 'dompurify'
import { fit, kindOf, QUALITY, QUIET_MS, renditionWidths, type StoredMime } from './assets.ts'
import { cleanSvg, svgText } from './svg-clean.ts'
import type { WebpAsk } from './webp.worker.ts'

/**
 * STORY 8.1 — A CHOSEN FILE, MADE INTO WHAT IS STORED, IN THE BROWSER (FR-K2, AD-12). Only these bytes ever leave it: the customer's
 * own file is never sent, and one that cannot be made is refused. A raster is decoded upright, stepped down to its stored size and
 * then to each narrower width, and encoded as WebP; an SVG is cleaned (`lib/svg-clean.ts`). The hash is the stored original's, so
 * one hash is one set of bytes (DW-345).
 */

export type Prepared = {
  mime: StoredMime
  w: number | null
  h: number | null
  hash: string
  /** each rendition key's bytes, `original` first */
  objects: Map<string, Blob>
  /** an SVG that lost a part that was drawn */
  lost: boolean
}

/** Why a file was refused — the names of `ASSET_WORDS`' sentences */
export type Refused = 'damaged' | 'unoptimized'

export async function prepareImage(file: File): Promise<Prepared | Refused> {
  // asked for by the first SVG and no sooner. One that will not come is the connection's fault and not the file's: it throws, and the
  // line may be tried again. Anything a browser throws at the file itself — a canvas it has no room for — it would throw again.
  const purify = kindOf(file) === 'svg' ? (await import('dompurify')).default : null
  return (purify === null ? raster(file) : svg(file, purify)).catch(() => 'unoptimized' as const)
}

async function svg(file: File, purify: DOMPurify): Promise<Prepared | Refused> {
  const bytes = await file.arrayBuffer().catch(() => null)
  const clean = bytes === null ? null : cleanSvg(svgText(bytes), purify, window)
  if (clean === null) return 'damaged'
  const original = new Blob([clean.xml], { type: 'image/svg+xml' })
  return { mime: 'image/svg+xml', w: clean.w, h: clean.h, hash: await sha256(original), objects: new Map([['original', original]]), lost: clean.lost }
}

async function raster(file: File): Promise<Prepared | Refused> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null)
  if (bitmap === null) return 'damaged'
  const { w, h } = fit(bitmap.width, bitmap.height)
  const objects = new Map<string, Blob>()
  let drawn: ImageBitmap | HTMLCanvasElement = bitmap
  for (const width of [w, ...renditionWidths(w)]) {
    drawn = stepDown(drawn, width, Math.max(1, Math.round((h * width) / w)))
    const blob = await webp(drawn)
    if (blob === null) return 'unoptimized'
    objects.set(objects.size === 0 ? 'original' : String(width), blob)
  }
  return { mime: 'image/webp', w, h, hash: await sha256(objects.get('original') as Blob), objects, lost: false }
}

/** No canvas larger than iOS's published limit, past which one comes out blank. No iPad is here to execute it on. */
const CANVAS_AREA = 4096 * 4096

/** Halved until it is near, then drawn at its size: one long jump drops detail a browser's smoothing never sees */
function stepDown(from: ImageBitmap | HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  let at = from
  while (at.width > w * 2) {
    const half = { w: Math.ceil(at.width / 2), h: Math.ceil(at.height / 2) }
    if (half.w * half.h > CANVAS_AREA) break
    at = draw(at, half.w, half.h)
  }
  return draw(at, w, h)
}

/** Drawn again at this size, and the one before let go at once, so a long run of photos holds one picture's pixels and not all of theirs */
function draw(from: ImageBitmap | HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d') as CanvasRenderingContext2D
  context.imageSmoothingQuality = 'high'
  context.drawImage(from, 0, 0, w, h)
  if ('close' in from) from.close()
  else from.width = 0
  return canvas
}

/** This browser has answered something else when it was asked for a WebP, and is not asked again */
let without = false

/** WebP IS CHECKED, NEVER ASSUMED: a browser that cannot encode it answers a PNG with no error, so the made blob's own type is the
 *  test, and the fallback encoder the answer. Null when neither can. */
async function webp(canvas: HTMLCanvasElement): Promise<Blob | null> {
  if (!without) {
    const blob = await new Promise<Blob | null>((made) => canvas.toBlob(made, 'image/webp', QUALITY))
    if (blob?.type === 'image/webp') return blob
    // no blob at all is this one image's trouble, and says nothing about the next
    without = blob !== null
  }
  const { data, width, height } = (canvas.getContext('2d') as CanvasRenderingContext2D).getImageData(0, 0, canvas.width, canvas.height)
  const bytes = await inWorker({ data: data.buffer, width, height, quality: QUALITY * 100 })
  return bytes === null ? null : new Blob([bytes], { type: 'image/webp' })
}

/** One worker for the page's life, asked for one image at a time; one that failed is let go, and the next image starts another */
let worker: Worker | null = null

function inWorker(ask: WebpAsk): Promise<ArrayBuffer | null> {
  return new Promise((resolve) => {
    const answer = (bytes: ArrayBuffer | null) => {
      window.clearTimeout(late)
      if (bytes === null) {
        worker?.terminate()
        worker = null
      }
      resolve(bytes)
    }
    // its wasm may be a download that never ends
    const late = window.setTimeout(() => answer(null), QUIET_MS)
    try {
      worker ??= new Worker(new URL('./webp.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (event: MessageEvent<ArrayBuffer | null>) => answer(event.data)
      worker.onerror = () => answer(null)
      worker.postMessage(ask, [ask.data])
    } catch {
      answer(null)
    }
  })
}

async function sha256(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
