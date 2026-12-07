// DW-339 (Story 7.33) — OUR OWN NOTES NEVER SHIP: the one scan for an internal reference in an emitted file — a decision's, a
// requirement's or a deferral's id (`R-21`, `AD-36`, `NFR-2`, the letter-bearing `FR-G7`), a story's number, a `ponytail` note.
//
// It reads only where a NOTE could be, because a customer's words are theirs: a newsletter called "Story 3" and a layer named
// "R-1" are content, never a fingerprint.
//   · a `.hbs`  — its comments alone: Handlebars', HTML's, and a `<style>`'s. A section's boundary comment opens with its
//                 layer's name, which is the customer's, so it is read from the category on;
//   · a `.css`  — its comments alone;
//   · `.json` and `.md` — nowhere: they carry the customer's words and no comment;
//   · any other file — a script, a licence — everywhere: nothing in one is typed by a customer.

import { HBS_COMMENT } from '@inflozo/library'

const REFERENCE = /\b(?:DW|AD|FR|NFR|R)-[A-Z]?\d+|\bStory \d+(?:\.\d+)?|ponytail/g

const CSS_COMMENT = /\/\*[^]*?(?:\*\/|$)/g
const HTML_COMMENT = /<!--[^]*?-->/g
const STYLE = /<style\b[^>]*>([^]*?)<\/style>/gi
/** The compiler's boundary comment, `{{!-- {layer} · {category} · {design} --}}`, on the line above its section's invocation
 *  — the line that tells it from a note of ours. A layer's name may hold ` · ` itself, so it is everything before the last two. */
const BOUNDARY = /^( *\{\{!-- ).*( · [^·\n]* · [^·\n]* --\}\})$(?=\n *\{\{> "sections\/)/gm

const comments = (path: string, text: string): string[] => {
  if (path.endsWith('.json') || path.endsWith('.md')) return []
  if (path.endsWith('.css')) return text.match(CSS_COMMENT) ?? []
  if (!path.endsWith('.hbs')) return [text]
  const read = text.replace(BOUNDARY, '$1$2')
  return [...(read.match(HBS_COMMENT) ?? []), ...(read.match(HTML_COMMENT) ?? []), ...[...read.matchAll(STYLE)].flatMap((m) => (m[1] as string).match(CSS_COMMENT) ?? [])]
}

/** Every internal reference `path` carries, as written, each once — `[]` when none. */
export const internalReferences = (path: string, text: string): string[] =>
  [...new Set(comments(path, text).flatMap((c) => c.match(REFERENCE) ?? []))]
