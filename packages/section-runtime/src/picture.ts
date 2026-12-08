// AD-12's two lists, in a file of their own (Story 8.1): the image library makes an upload's sizes and names from them in the
// browser, and reaching them through the index would put both emitters on every page of the app.

/** FR-J3's fixed rendition set, never `image_sizes` (AD-12): each key is its candidate's width */
export const RENDITION_KEYS = ['400', '800', '1600'] as const

/** Story 8.1's mime allowlist and the extension each bundled file takes (AD-12) — the compile's names and the shell's contract
 *  check read this one list, and `BUNDLED_PICTURE_RE`'s extensions are its values */
export const PICTURE_EXT: Readonly<Record<string, string>> = { 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif' }
