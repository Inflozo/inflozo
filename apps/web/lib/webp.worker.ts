import encode from '@jsquash/webp/encode.js'

/**
 * STORY 8.1 — THE WEBP ENCODER FOR A BROWSER THAT HAS NONE (Safari, at any version: MEASUREMENTS §98). libwebp as wasm, run in a
 * worker because the page's content-security policy refuses to compile any: a worker takes the policy of its OWN file, and
 * `proxy.ts`'s matcher leaves `/_next/` without one. Executed on a production build at Story 8.1's Dev, the page refusing the
 * same compile as the control. Nothing loads it but `lib/prepare-image.ts`, on the first image the browser cannot encode.
 */

export type WebpAsk = { data: ArrayBuffer; width: number; height: number; quality: number }

const scope = self as unknown as { onmessage: (e: MessageEvent<WebpAsk>) => void; postMessage: (m: ArrayBuffer | null, t?: Transferable[]) => void }

scope.onmessage = async ({ data: { data, width, height, quality } }) => {
  try {
    const bytes = await encode(new ImageData(new Uint8ClampedArray(data), width, height), { quality })
    scope.postMessage(bytes, [bytes])
  } catch (error) {
    console.error('webp: the encoder failed', error)
    scope.postMessage(null)
  }
}
