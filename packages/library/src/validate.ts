// The validator. It refuses anything outside the contract in `vocabulary.ts` and `registry.ts`,
// and it returns a LIST of failures rather than throwing on the first — an author fixing a design
// wants every problem in one pass, not one per run.
//
// ponytail: the scan is LEXICAL — a regex over each tag's attribute run. Its job here is to refuse
// an unknown directive and a malformed value, which is a token-level question. The tree-aware
// questions it deliberately cannot answer — nesting depth, a `data-else` with no `data-if` sibling,
// repeat containment, a raw `{{…}}` written into authored markup where `data-helper` belongs —
// need a real parse, and Story 4.2 brings a real parser for the two emitters. When it lands, move
// these checks behind it and add the four above; the grammar below does not change. Where a binding
// is LEGAL — a `data-repeat` over a context path that does not exist (`post.tagz`), a post field at the
// top of index.hbs — is a question about the tree and the target, so since Story 4.6 it is asked by the
// runtime's scope walk (`section-runtime/src/core.ts`, `checkBindings`) against the context matrix
// (`contexts.ts`), whenever a render names its template. This scan still refuses what it can see alone.

import {
  ASK_FLAGS, BACKGROUND_ROLES, BINDING_CONTEXTS, COMPILE_TARGETS, CONTROL_CAP, CONTROL_GROUPS, CONTROL_NAME_RE, PORTAL_ACTIONS,
  CONTROL_TYPES, CONTROL_WORD_RE, CSS_WIDE_KEYWORDS, DARK_CAPABILITIES, DIRECTIVES, FOREIGN_ATTR_RE, GET_FORBIDDEN_TARGETS, GET_SOURCES,
  INLINE_STYLE_RE, INLINE_TOKENS, MARKS, MEDIA_FALLBACK_REFUSAL, PAGE_NUMBER, PAGINATED_TARGETS, PAYWALL_TARGET, PLACEHOLDERS,
  MEMBERSHIP_FILES, PROP_TYPES, RETIRED_DIRECTIVES, ROUTE_TEMPLATE_TARGET,
  SIDEBAR_GROUPS, SURFACES, UNIVERSALS, UNIVERSAL_CONTROLS, URL_ATTRS, bindsUrlAttr, formAsk, isCompileTarget, isIsoDate, parseTAttr, parseTCall,
  ORBIT_WEEKLY_SEED, PILL_CHARS, pillRefusal, portalAsk, safeUrl, splitFirst, splitTop, tCallRefusals, valueWords,
} from './vocabulary.ts'
import type { MemberAsk } from './vocabulary.ts'
import { ACTION_AUDIENCES } from './vocabulary.ts'
import { CATALOG, catalogPropRefusal } from './catalog.ts'
import { CONTEXTS_BY_TARGET, PAYWALL_CATEGORIES } from './placement.ts'
import type { CategoryContent, ControlDef, DataBinding, DesignJson, IconLookup } from './registry.ts'

export type Failure = { code: string; message: string }

const push = (out: Failure[], code: string, message: string) => { out.push({ code, message }) }

/** Every place a parsed JSON file carries null, as a path. Nothing in design.json or content.json takes null — a field
 *  that does not apply is left out — and the checks below read fields of fields, so null is refused before any of
 *  them runs: an author reads which field, never a stack trace. ONE EXCEPTION (Story 7.27b): a control map's `to: null`
 *  is FR-J14's "dropped", the map's own word for a control that goes, and its shape is checked below. */
function nullFailures(file: string, value: unknown, path = ''): Failure[] {
  if (value === null && /^migrations\[\d+\]\.to$/.test(path)) return []
  if (value === null) return [{ code: 'json-null', message: `${file} carries null at ${path || 'its top'}. Nothing here takes null — leave out a field that does not apply.` }]
  if (typeof value !== 'object') return []
  return Object.entries(value as object).flatMap(([k, v]) => nullFailures(file, v, Array.isArray(value) ? `${path}[${k}]` : path ? `${path}.${k}` : k))
}

// ─── the lexical scan ────────────────────────────────────────────────────────

export type ScannedTag = { name: string; attrs: Array<[string, string]> }

const TAG_RE = /<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g
const ATTR_RE = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g

/** Every element-opening tag in document order, comments removed. The FIRST is the section root. */
export function scanTags(html: string): ScannedTag[] {
  const body = html.replace(/<!--[\s\S]*?-->/g, '')
  const out: ScannedTag[] = []
  let t: RegExpExecArray | null
  TAG_RE.lastIndex = 0
  while ((t = TAG_RE.exec(body)) !== null) {
    const attrs: Array<[string, string]> = []
    const blob = t[2] ?? ''
    let a: RegExpExecArray | null
    ATTR_RE.lastIndex = 0
    while ((a = ATTR_RE.exec(blob)) !== null) {
      attrs.push([a[1] ?? '', a[2] ?? a[3] ?? a[4] ?? ''])
    }
    out.push({ name: (t[1] ?? '').toLowerCase(), attrs })
  }
  return out
}

// ─── Story 5.20 — the member asks a design makes, and the flags around each (R-4) ─────────────────────────────────

/** One element that asks a visitor to join, with every `data-if` path on it and on the elements around it. */
export type MemberAskAt = { tag: string; ask: MemberAsk; how: string; gates: readonly string[] }

const VOID_TAGS: ReadonlySet<string> = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const TOKEN_RE = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g

/** EVERY MEMBER ASK THE MARKUP MAKES, read from the attributes that make one: a `data-members-form` that subscribes or
 *  signs up, a `data-portal` whose action signs up, upgrades or opens the plans, and a `data-portal` a Ghost binding
 *  writes (`data-bind-attr="data-portal:signup/{id}/monthly"`, read by its literal head). Each carries the `data-if`
 *  paths on its own element and on every element around it — the one lexical question R-4 asks, so a tag stack over
 *  the tokens answers it with no tree: an element that is not void and does not close itself stays open until its
 *  closing tag. `member-ask-ungated` reads this, and so does the editor's member-ask line (`apps/web/lib/paywall.ts`'s
 *  `askOf`), so the two can never disagree about which designs ask. */
export function memberAsks(html: string): MemberAskAt[] {
  const out: MemberAskAt[] = []
  for (const { name, attr, around } of tagsInContext(html)) {
    const gates = [...around, { attr }].map((o) => o.attr('data-if')).filter((g): g is string => g !== undefined)
    const found: [MemberAsk | null, string][] = []
    const form = attr('data-members-form')
    if (form !== undefined) found.push([formAsk(form), `data-members-form="${form}"`])
    const portal = attr('data-portal')
    if (portal !== undefined) found.push([portalAsk(portal), `data-portal="${portal}"`])
    for (const entry of (attr('data-bind-attr') ?? '').split(';')) {
      const [a, spec] = splitFirst(entry.trim(), ':')
      // each bound `{token}` stands in as a value: `signup/{tier}/monthly` signs up to a TIER, which is a paid ask
      if (a.trim().toLowerCase() === 'data-portal' && spec !== undefined) found.push([portalAsk(spec.replace(/\{[^}]*\}/g, 'x')), `data-bind-attr="data-portal:${spec}"`])
    }
    for (const [ask, how] of found) if (ask !== null) out.push({ tag: name, ask, how, gates })
  }
  return out
}

type TagAt = { name: string; attr: (n: string) => string | undefined }

/** Every start tag in the markup with the elements still open around it, outermost first — the ONE ancestor walk
 *  (`memberAsks`' R-4 question and Portal's form, DW-161). A tag stack over the tokens answers it with no tree: an element
 *  that is not void and does not close itself stays open until its closing tag, and a closing tag closes the nearest open
 *  element of its name and everything opened inside it that was never closed. */
function* tagsInContext(html: string): Generator<TagAt & { around: readonly TagAt[] }> {
  const open: TagAt[] = []
  for (const t of html.matchAll(TOKEN_RE)) {
    if (t[0].startsWith('<!--')) continue
    if (t[1] !== undefined) {
      const at = open.map((o) => o.name).lastIndexOf(t[1].toLowerCase())
      if (at !== -1) open.length = at
      continue
    }
    const name = (t[2] ?? '').toLowerCase()
    const blob = t[3] ?? ''
    const attrs: Array<[string, string]> = []
    ATTR_RE.lastIndex = 0
    for (let a = ATTR_RE.exec(blob); a !== null; a = ATTR_RE.exec(blob)) attrs.push([(a[1] ?? '').toLowerCase(), a[2] ?? a[3] ?? a[4] ?? ''])
    const tag = { name, attr: (n: string) => attrs.find(([k]) => k === n)?.[1] }
    yield { ...tag, around: [...open] }
    if (!VOID_TAGS.has(name) && !/\/\s*$/.test(blob)) open.push(tag)
  }
}
export type MarkupOptions = {
  /** the control names this design declares, WITHOUT the `data-` prefix. When omitted, the root's
   *  unrecognised `data-*` attributes are assumed to be controls and neither direction is checked. */
  controls?: readonly string[]
  /** Story 4.5 — the values each control OFFERS on this design, universals included and narrowed, so
   *  a root value outside its set is refused. An empty list is R-103's no-value lock: the root must
   *  not carry it at all. Omitted (the stress archetypes pass names only), values are not checked. */
  controlValues?: Readonly<Record<string, readonly string[]>>
  /** the category's union, when it is available. Without it the prop GRAMMAR is still checked;
   *  only resolution against the union is skipped. */
  content?: CategoryContent
  /** the design's compile targets, so `data-target` cannot name one the design cannot compile to */
  compileTarget?: readonly string[]
  /** the design's declared queries, so a `data-repeat` key and its declaration are checked against
   *  each other in the one direction a lexical scan can answer (see `binding-unreferenced`) */
  dataBindings?: Record<string, DataBinding>
}

/** The directives that give an element a field a `data-empty` guard can be derived from. */
const GUARDABLE = Object.keys(DIRECTIVES).filter((k) => DIRECTIVES[k]?.guardable === true)

/** Story 4.9 — the directives that replace an element's TEXT. One element carries one text, so `data-t` beside
 *  any of them would be one silently replacing the other; and V1's tree half exempts text under them. */
export const TEXT_DIRECTIVES: readonly string[] = ['data-prop', 'data-bind', 'data-t', 'data-helper', 'data-initials', 'data-index', 'data-text']

export function validateMarkup(html: string, opts: MarkupOptions = {}): Failure[] {
  const out: Failure[] = []
  const tags = scanTags(html)
  if (tags.length === 0) {
    push(out, 'no-root', 'the markup has no element — a design source is a section root with its content inside it.')
    return out
  }
  const declared = opts.controls === undefined ? null : new Set(opts.controls)
  const seenControls = new Set<string>()
  const referencedKeys = new Set<string>()
  // DW-213: every cap each authored list path is drawn with — a missing cap is a cap (`null`)
  const itemCaps = new Map<string, Set<string | null>>()

  tags.forEach((tag, i) => {
    const isRoot = i === 0
    const names = tag.attrs.map(([k]) => k.toLowerCase())
    const attr = (n: string) => tag.attrs.find(([k]) => k.toLowerCase() === n)?.[1]

    // The scan reads every attribute; a browser reads the FIRST of a duplicated name and drops the
    // rest silently, so a second `data-bind` on one tag is content that never renders.
    const dup = names.find((n, j) => names.indexOf(n) !== j)
    if (dup !== undefined) {
      push(out, 'duplicate-attribute', `<${tag.name}> carries ${dup} twice — a browser keeps the first and drops the rest silently. One directive per name per element; the list forms take a semicolon-separated list.`)
    }
    if ((names.includes('data-repeat-limit') || names.includes('data-partial')) && !names.includes('data-repeat')) {
      push(out, 'orphan-repeat-modifier', `<${tag.name}> carries data-repeat-limit or data-partial with no data-repeat on the same element — both modify a repeat and would be silently ignored.`)
    }
    // Story 5.11 — the same rule for the AUTHORED list's cap: a modifier with nothing to modify ships verbatim.
    if (names.includes('data-items-limit') && !names.includes('data-items')) {
      push(out, 'orphan-items-limit', `<${tag.name}> carries data-items-limit with no data-items on the same element — it modifies an authored list and would be silently ignored.`)
    }
    const items = attr('data-items')
    // review 5.24c: compared as a NUMBER, so "3" and " 03" are one cap; a value that is not a number is its own cap and
    // `bad-items-limit` names it
    if (items !== undefined) itemCaps.set(items, (itemCaps.get(items) ?? new Set()).add(attr('data-items-limit') === undefined ? null : String(Number(attr('data-items-limit')))))
    if (names.includes('data-if') && names.includes('data-else')) {
      push(out, 'if-and-else', `<${tag.name}> carries both data-if and data-else — the two arms are two SIBLING elements.`)
    }
    // FR-H8 again: a guard derived from a token template is `{{#if signup/{tier}}}` — present,
    // garbage, never true. The element is guarded on its URL entry's field when it has one, and on its
    // first entry's otherwise (the runtime's rule); a guard entry that is a template has no single field.
    const bindAttr = attr('data-bind-attr')
    if (names.includes('data-empty') && bindAttr !== undefined && !names.includes('data-bind')) {
      const entries = bindAttr.split(';').map((e) => e.trim()).filter((e) => e !== '').map((e) => splitFirst(e, ':'))
      const guardSpec = (entries.find(([a]) => URL_ATTRS.has(a.trim().toLowerCase())) ?? entries[0])?.[1] ?? ''
      if (guardSpec.includes('{')) {
        push(out, 'guard-on-template', `<${tag.name} data-empty> would guard on "${guardSpec}", a token template. The element is guarded on its URL entry's field, or on its first entry's when it binds no URL; make that entry a plain path, or move the guard.`)
      }
    }
    if (attr('data-empty') === 'fallback' && (names.includes('data-bind-srcset') || (bindAttr !== undefined && bindsUrlAttr(bindAttr)))) {
      push(out, 'media-fallback', `<${tag.name}> — ${MEDIA_FALLBACK_REFUSAL}`)
    }
    const repeat = attr('data-repeat')
    if (repeat !== undefined && opts.dataBindings !== undefined
      && Object.prototype.hasOwnProperty.call(opts.dataBindings, repeat)) {
      referencedKeys.add(repeat)
      if (names.includes('data-repeat-limit')) {
        push(out, 'limit-authored-twice', `<${tag.name} data-repeat="${repeat}"> carries data-repeat-limit, and the query "${repeat}" already declares its own limit in dataBindings. One number, one place: the query's.`)
      }
    }

    // Story 7.13's review — the divider card's glyph is `cards.css`' `hr:not([class])`, which reaches every classless `<hr>` on
    // a page; a design's own rule carries its class, so only the post's own dividers (Ghost's bare `<hr>`) take the glyph
    if (tag.name === 'hr' && attr('class') === undefined) {
      push(out, 'bare-hr', `<hr> carries no class — a bare <hr> is how Ghost prints a post's divider card, and the divider's glyph (Editor cards) restyles every one on the page. Give the design's rule a class of its own.`)
    }

    if (tag.name === 'script') {
      push(out, 'authored-script', `<script> — a design ships no script of its own: every script a theme runs is FR-G7's registry, bundled into main.js by bundle(), and checkThemeJs proves assets/js/ holds nothing else. Declare a module with data-module instead.`)
    }
    for (const [rawName, value] of tag.attrs) {
      const name = rawName.toLowerCase()

      // Story 4.7 review: FR-G7(1) — the only script a theme runs is bundle()'s main.js, so authored markup
      // carries no script at all: no <script> element, no on* handler, no javascript: URL. AD-36 (3) closed
      // the BOUND form (`data-bind-attr="onload:…"`); this is the authored form, refused at the same door.
      if (name.startsWith('on') || /^javascript:/i.test(value.replace(/[\s\u0000-\u001f]/g, ''))) {
        push(out, 'authored-script', `<${tag.name} ${rawName}="${value}"> — a design ships no script of its own: every script a theme runs is FR-G7's registry, bundled into main.js, so authored markup carries no on* handler and no javascript: URL. Declare a module with data-module instead.`)
        continue
      }
      // Story 4.7: `core` sets `js-enabled` on the element whose module it mounts, and removes it when
      // the mount stops. Authored, the element would sit in its JavaScript branch with no script running.
      if (name === 'class' && value.split(/\s+/).includes('js-enabled')) {
        push(out, 'js-enabled-authored', `<${tag.name} class="${value}"> — js-enabled is set by core on the element whose module it mounts, and a design never writes it: authored, the section sits in its JavaScript branch with JavaScript off, while editing and under reduced motion. Select on it in style.css instead.`)
        continue
      }
      // AD-3's one carve-out, machine-checked.
      if (name === 'style') {
        if (!INLINE_STYLE_RE.test(value)) {
          push(out, 'inline-style', `<${tag.name} style="${value}"> — AD-3 permits an inline style that sets a SINGLE CSS custom property to a pack token (\`--x: var(--accent)\`) and nothing else — §7.3 allows no hex outside the Style Pack. Use the design's stylesheet, or data-bind-style for a bound value.`)
        }
        continue
      }
      if (!name.startsWith('data-')) continue
      // `data-portal` and `data-ghost-search` are Ghost's own attributes, not Inflozo directives;
      // the first is in the bindable allow-list and the second is a directive of its own.
      if (name === 'data-portal') continue
      // Story 4.9 — S5: both emitters stamp data-i18n-* on a module's mount from the registry's strings
      if (name.startsWith('data-i18n-')) {
        push(out, 'bad-value', `<${tag.name} ${name}> — both emitters stamp data-i18n-* on a module's mount from FR-G7's registry strings (S5); a design never writes one.`)
        continue
      }
      // Story 5.3 (review): the editor's own prefix — its stamps, its state marks and the chrome keyed on them. An
      // authored one would be lifted as a stamp and make its element editable against that prop, or paint the
      // editing haze at rest.
      if (name.startsWith('data-inflozo-')) {
        push(out, 'editor-attribute', `<${tag.name} ${name}> — data-inflozo-* is the editor's own prefix: the canvas emitter's editing stamps and the state marks its chrome is keyed on. A design never writes one.`)
        continue
      }
      // Story 6.5 — and its neighbour: the hook both emitters stamp on a section whose dark override is in force
      if (name === 'data-instance') {
        push(out, 'instance-attribute', `<${tag.name} data-instance> — the emitters stamp data-instance on a section whose dark override the token block writes (darkOverrideCss, Story 6.5). A design never writes one.`)
        continue
      }
      // Story 7.11 — and the site logo's: the emitters stamp it on a picture of `@site.logo`, and the token block's dark
      // logo rule selects it, so an authored one would draw the site's Dark logo over a picture that is not Ghost's logo
      if (name === 'data-site-logo') {
        push(out, 'site-logo-attribute', `<${tag.name} data-site-logo> — the emitters stamp data-site-logo on a picture whose src binds @site.logo, and the token block draws the site's Dark logo there in dark (Story 7.11). A design never writes one.`)
        continue
      }
      if (name === 'data-logo-dark') {
        push(out, 'site-logo-attribute', `<${tag.name} data-logo-dark> — the emitters stamp data-logo-dark, with --logo-dark beside it, on a design's own picture whose image prop names a dark-ground picture that is set, and the token block draws that picture there in dark (Story 9.1a). A design never writes one.`)
        continue
      }

      const retired = RETIRED_DIRECTIVES[name]
      if (retired !== undefined) {
        push(out, 'retired-directive', `<${tag.name} ${name}> is ${retired}`)
        continue
      }

      const directive = DIRECTIVES[name]
      if (directive !== undefined) {
        const why = directive.parse(value)
        if (why !== null) push(out, 'bad-value', `<${tag.name} ${name}="${value}"> — ${why}`)
        // Story 4.9 — V2 and V4, read from the catalog once the grammar holds
        else if (name === 'data-t' || name === 'data-t-attr') {
          const calls = name === 'data-t' ? [parseTCall(value)] : parseTAttr(value)
          for (const call of typeof calls === 'string' ? [] : calls) {
            if (typeof call === 'string') continue
            for (const r of tCallRefusals(call)) push(out, r.code, `<${tag.name} ${name}="${value}"> — ${r.message}`)
          }
        }
        // V1's lexical half: a data-text template's literal words are English outside the catalog
        else if (name === 'data-text') {
          const words = value.replace(/\{[^{}]*\}/g, ' ').trim()
          if (/[\p{L}\p{N}]/u.test(words)) {
            push(out, 'chrome-literal', `<${tag.name} data-text="${value}"> prints "${words}" as literal English — visitor-facing text is a catalog string (data-t, with the value as a param) or a content prop, so it can be translated (FR-Q6, V1). data-text keeps its {path} tokens only.`)
          }
        }
        continue
      }

      // Not a directive. On the root it is a control; anywhere else it is nothing at all.
      const control = name.slice('data-'.length)
      if (!isRoot) {
        push(out, 'unknown-directive', `<${tag.name} ${name}> is not in the directive set. A control is ONE attribute on the section root (AD-3), and the set is closed: ${Object.keys(DIRECTIVES).join(', ')}.`)
        continue
      }
      seenControls.add(control)
      const offered = opts.controlValues !== undefined && Object.prototype.hasOwnProperty.call(opts.controlValues, control)
        ? opts.controlValues[control]
        : undefined
      if (offered !== undefined && offered.length === 0) {
        push(out, 'universal-locked-on-root', `the root carries ${name}, and this design locks that control with no value (R-103) — a design whose look is what is behind it paints no ${control} of its own, so the attribute must be absent.`)
      } else if (offered !== undefined && !offered.includes(value)) {
        push(out, 'root-control-value', `the root carries ${name}="${value}", which is not among the values this design offers for "${control}": ${offered.join(' · ')}.`)
      }
      if (declared !== null
        && !declared.has(control)
        && !(UNIVERSAL_CONTROLS as readonly string[]).includes(control)) {
        push(out, 'root-control-undeclared', `the root carries ${name} but no control named "${control}" is in controlSchema — the stylesheet must never select on an attribute the design does not own (AD-3).`)
      }
    }

    // Story 4.9 — `data-t` guards on its params and hides: its only fallback is the authored English, which V1
    // refuses. And one element carries one text.
    if (names.includes('data-t')) {
      if (names.includes('data-empty')) {
        push(out, 'bad-value', `<${tag.name} data-t data-empty> — a data-t element hides when a param is empty; its only static fallback is the authored English sample, which V1 refuses, so data-empty does not apply.`)
      }
      const other = TEXT_DIRECTIVES.filter((d) => d !== 'data-t' && names.includes(d))
      if (other.length > 0 || attr('data-pagination') === 'numbers') {
        push(out, 'bad-value', `<${tag.name}> carries data-t and ${other[0] ?? 'data-pagination="numbers"'} — one element carries one text, and the second would silently replace the first.`)
      }
    }
    const tAttr = attr('data-t-attr')
    if (tAttr !== undefined) {
      const taken = [attr('data-bind-attr'), attr('data-prop-attr')].flatMap((l) => (l ?? '').split(';').map((e) => splitFirst(e.trim(), ':')[0].trim().toLowerCase()))
      for (const e of tAttr.split(';')) {
        const a = splitFirst(e.trim(), ':')[0].trim().toLowerCase()
        if (a !== '' && taken.includes(a)) push(out, 'bad-value', `<${tag.name}> writes ${a} from data-t-attr and from a binding — one attribute holds one value.`)
      }
    }

    // FR-H8: a guard needs a field to be derived FROM. A `data-empty` with nothing to guard emits
    // `{{#if}}` on nothing, which is the shape of the round-4 defect: present, and empty.
    if (names.includes('data-empty') && !GUARDABLE.some((g) => names.includes(g))) {
      push(out, 'guard-without-source', `<${tag.name} data-empty> has no bound or authored value on the same element. The guard is derived from the BOUND FIELD (${GUARDABLE.join(' / ')}), never from a helper argument — a guard on a date FORMAT renders nothing and loses the content permanently.`)
    }

    // Resolution against the category's union, when we have it.
    if (opts.content !== undefined) {
      for (const [rawName, value] of tag.attrs) {
        const name = rawName.toLowerCase()
        const paths = name === 'data-prop' || name === 'data-items' || name === 'data-initials' || name === 'data-show'
          ? [value]
          : name === 'data-prop-attr'
            ? value.split(';').map((e) => e.split(':').slice(1).join(':')).filter((s) => s !== '')
            : []
        for (const p of paths) {
          if (p === '') continue
          const prop = Object.prototype.hasOwnProperty.call(opts.content.props, p) ? opts.content.props[p] : undefined
          if (prop === undefined) {
            push(out, 'unknown-prop', `<${tag.name} ${name}="${value}"> names "${p}", which ${opts.content.category}'s content.json does not declare. A content prop never crosses a category boundary (R-102) — add it to this category's union.`)
            continue
          }
          // The directive's kind must agree with the prop's type, or the compiler bakes an array
          // as text or repeats over a string.
          // Story 4.5: an icon is drawn INTO the element and a date is printed as its text, so both
          // are `data-prop` kinds too.
          // Story 4.6: initials are baked from a name the user TYPED, so only a plain text prop (R-2).
          const want = name === 'data-items' ? ['array'] : name === 'data-prop' ? ['text', 'richtext', 'icon', 'date'] : name === 'data-initials' ? ['text'] : name === 'data-show' ? ['switch'] : null
          if (want !== null && !want.includes(prop.type)) {
            push(out, 'prop-type-mismatch', `<${tag.name} ${name}="${value}"> — "${p}" is a ${prop.type} prop, and ${name} takes ${want.join(' or ')}.`)
          }
        }
      }
    }

    if (opts.compileTarget !== undefined) {
      const target = tag.attrs.find(([k]) => k.toLowerCase() === 'data-target')
      if (target !== undefined) {
        for (const t of target[1].split(';').map((s) => s.trim()).filter((s) => s !== '')) {
          if (!opts.compileTarget.includes(t)) {
            push(out, 'target-not-declared', `data-target="${t}" — the design's compileTarget does not include ${t}, so that subtree can never be emitted.`)
          }
        }
      }
    }
  })

  // The one direction a lexical scan CAN answer about a query key: every declared query is
  // referenced. The other direction — a `data-repeat` over a context path that does not exist — is
  // the context matrix's, asked by the runtime's scope walk when a render names its target (Story
  // 4.6). A typo in a key (`latst`) fails here anyway, because the key it was meant to be goes
  // unreferenced.
  for (const k of Object.keys(opts.dataBindings ?? {})) {
    if (!referencedKeys.has(k)) {
      push(out, 'binding-unreferenced', `dataBindings declares "${k}" and no data-repeat in the markup names it — a query nothing repeats over is dead, or the repeat that meant to name it is misspelt.`)
    }
  }

  // DW-213 — one list, one cap: the panel reports the first element's (`itemsShown`), so a second copy capped otherwise
  // would show a different number than the panel says. Two caps on one path are an authoring mistake, never a render case.
  for (const [path, caps] of itemCaps) {
    if (caps.size > 1) {
      push(out, 'items-limit-conflict', `data-items="${path}" is drawn with ${[...caps].map((c) => (c === null ? 'no cap' : `a cap of ${c}`)).join(' and with ')} — one list shows one number, and the panel reports the first copy's (FR-D13), so the others would disagree with it. Give every copy the same data-items-limit, or none.`)
    }
  }

  // DW-161 — Portal reads the email box and the error line only INSIDE the form it submits: outside one, the form sends
  // nothing and its message lands nowhere, and every other check would pass
  for (const { name, attr, around } of tagsInContext(html)) {
    for (const field of ['data-members-email', 'data-members-error']) {
      if (attr(field) !== undefined && !around.some((o) => o.attr('data-members-form') !== undefined)) {
        push(out, 'members-field-outside-form', `<${name} ${field}> sits inside no data-members-form — Portal reads the email box and the error line only inside the form it submits, so the form would send nothing and its message would land nowhere. Put it inside the form.`)
      }
    }
  }

  // Story 5.20 — R-4: an ask to join ships behind the site's OWN flag for it, or a site that cannot take it shows a
  // sign-up nobody can complete. A tier count or `@site.members_enabled` never stands in for the flag.
  for (const a of memberAsks(html)) {
    const flag = ASK_FLAGS[a.ask]
    if (!a.gates.includes(flag)) {
      push(out, 'member-ask-ungated', `<${a.tag} ${a.how}> asks a visitor to join ${a.ask === 'paid' ? 'a paid plan' : 'for free'} and sits inside no data-if="${flag}", so a site that cannot take the ask would still show it — a sign-up nobody can complete (R-4). Put data-if="${flag}" on it or on an element around it; a tier count or @site.members_enabled alone never says the site takes this ask.`)
    }
  }

  // The other direction (exit construct 5): every declared control must be ON the root, or the
  // control is invisible to the stylesheet and the sidebar writes an attribute nothing reads.
  if (declared !== null) {
    for (const c of declared) {
      if (!seenControls.has(c)) {
        push(out, 'root-control-missing', `controlSchema declares "${c}" but the root carries no data-${c} — a control is one attribute on the section root (AD-3), and the two must match in both directions.`)
      }
    }
    for (const u of UNIVERSAL_CONTROLS) {
      if (opts.controlValues?.[u]?.length === 0) continue // R-103's no-value lock: absent is correct
      if (!seenControls.has(u)) {
        push(out, 'universal-control-missing', `the root carries no data-${u} — the three universal controls (${UNIVERSAL_CONTROLS.join(', ')}) sit on EVERY section (FR-F3) and are declared once, never per design.`)
      }
    }
  }

  return out
}

// ─── design.json ─────────────────────────────────────────────────────────────

/** The grammar of ONE `dataBindings` entry, in one place: `validateDesignJson` runs it over a
 *  design, and `@inflozo/ghost-shim`'s `getQuery` runs it again at EMISSION, because the runtime is
 *  handed `dataBindings` as an input and never runs the design validator — a filter the validator
 *  never saw would otherwise reach a `{{#get}}` by concatenation (AD-36 2, Story 4.3 review).
 *
 *  STORY 5.19 — `declared: false` is a query that is NOT a declaration: a secondary feed's, built by the Data group's
 *  fold over the native `posts` (`@inflozo/section-runtime`'s `feedQuery`). It is the same grammar with the one
 *  declaration-only rule not asked — the KEY, which names a `data-repeat` and which such a query does not have — so it
 *  is never validated by a second grammar. */
export function validateDataBinding(k: string, b: DataBinding, { declared = true }: { declared?: boolean } = {}): Failure[] {
  const out: Failure[] = []
  if (declared && (!/^[a-z][a-z0-9_]*$/.test(k) || (GET_SOURCES as readonly string[]).includes(k))) {
    push(out, 'bad-get-key', `dataBindings key "${k}" — a key is a lowercase identifier the markup names in data-repeat, and it may not be a source name (${GET_SOURCES.join(', ')}), which a data-repeat would read as a context path instead.`)
  }
  if (b.ids !== undefined) {
    // R-20: hand-picked order is N single-id gets, in this order, and there is no cap — the
    // panel warns past 25, which is Story 5.19's Source panel and not a refusal.
    if (!Array.isArray(b.ids) || b.ids.length === 0 || !b.ids.every((id) => typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id))) {
      push(out, 'bad-get-ids', `dataBindings.${k}.ids must be a non-empty list of ids (letters, digits, _ and -) — a hand-picked order is one single-id get per entry (R-20).`)
    }
    if (b.filter !== undefined || b.limit !== undefined || b.order !== undefined) {
      push(out, 'bad-get-ids', `dataBindings.${k} declares ids AND a filter, limit or order. A hand-picked order IS the filter, the limit and the order (R-20) — declare one or the other.`)
    }
  }
  // R-108: a fixed query is the design's own number and order, so the declaration must carry both, and a
  // hand-picked list already fixes both by construction (R-20)
  const fixed = (b as { fixed?: unknown }).fixed
  if (fixed !== undefined) {
    if (fixed !== true) {
      push(out, 'bad-get-fixed', `dataBindings.${k}.fixed is ${JSON.stringify(fixed)} — fixed is true or absent. A design fixes its query, or the customer's Show and Order apply (R-108).`)
    } else if (b.ids !== undefined) {
      push(out, 'bad-get-fixed', `dataBindings.${k} declares fixed AND ids. A hand-picked list is already fixed — its picks are its number and its order (R-20) — so fixed says nothing beside it.`)
    } else if (b.limit === undefined || b.order === undefined) {
      push(out, 'bad-get-fixed', `dataBindings.${k} is fixed and does not declare both a limit and an order. A fixed query offers the customer neither, so the design states both (R-108).`)
    }
  }
  if (!(GET_SOURCES as readonly string[]).includes(b.source)) {
    push(out, 'bad-get-source', `dataBindings.${k}.source "${b.source}" is not queryable. Sources: ${GET_SOURCES.join(', ')}.`)
  }
  if (b.limit !== undefined && (!Number.isInteger(b.limit) || b.limit < 1 || b.limit > 100)) {
    push(out, 'bad-get-limit', `dataBindings.${k}.limit must be 1–100. limit="all" is capped at 100 (FR-H2) and trips gscan on 6.x.`)
  }
  // DW-258 (Story 5.24e): the class admits the Latin-1 letters `GHOST_SLUG_RE` does (× and ß–þ, what Ghost's slugify really
  // writes) — the shim runs this rule AGAIN on the folded binding at emission, so a stored `café` tag would otherwise throw
  if (b.filter !== undefined && !/^[A-Za-z0-9_×ß-þ.:,+\-[\]'"\s]+$/.test(b.filter)) {
    push(out, 'bad-get-filter', `dataBindings.${k}.filter carries a character NQL does not use. A filter is declared here and referenced by key from the markup, never written into an attribute — so it is validated once, never interpolated (AD-36).`)
  } else if (b.filter !== undefined && (b.filter.split('[').length !== b.filter.split(']').length || /['"]/.test(b.filter.replace(/'[^']*'|"[^"]*"/g, '')))) {
    // review 5.24c: an unclosed [ or quote validated green and the preview answered no rows — `splitTop` never closes it
    push(out, 'bad-get-filter', `dataBindings.${k}.filter "${b.filter}" leaves a [ ] or a quote unclosed, so no clause can be read from it.`)
  } else if (b.filter !== undefined && splitTop(b.filter, ',').length > 1) {
    // DW-104: the offline preview refuses a top-level `,` (an "or"), so a design declaring one would validate green and
    // preview empty; the Data group composes none (P0·5's Source is single-pick). A list inside [...] is one clause.
    push(out, 'bad-get-filter', `dataBindings.${k}.filter "${b.filter}" joins two parts with a top-level "," (an or), which the preview cannot evaluate — join with + to narrow, or list the values of one field in [a,b].`)
  }
  if (b.order !== undefined && !/^[a-z_]+ (asc|desc)$/.test(b.order)) {
    push(out, 'bad-get-order', `dataBindings.${k}.order must be "<field> asc" or "<field> desc" — got ${JSON.stringify(b.order)}.`)
  }
  // Story 5.20 — FR-H6: the Content API answers every ACTIVE tier, a hidden one included (MEASUREMENTS §54, executed on
  // both majors), so a tier list that does not ask for the public paid ones shows a tier the site keeps hidden. Both
  // clauses, each at the top level of the filter — anything joined to them with `+` only narrows further.
  if (b.source === 'tiers') {
    const clauses = (b.filter ?? '').split('+').map((c) => c.trim())
    if (!clauses.includes('type:paid') || !clauses.includes('visibility:public')) {
      push(out, 'tiers-unfiltered', `dataBindings.${k} queries tiers without the filter "type:paid+visibility:public". Ghost answers every active tier, a hidden one included (MEASUREMENTS §54), so the list would show a tier the site keeps hidden (FR-H6). Declare filter "type:paid+visibility:public"; anything joined to it with + only narrows it further.`)
    }
  }
  return out
}

/** The CSS-wide words anywhere in one control declaration — values, default, labels, the dependency. */
function cssWideIn(c: ControlDef): string[] {
  const all = [...(Array.isArray(c.values) ? c.values : []), c.default, c.disabledBy?.whenValue, c.disabledBy?.inForce, ...Object.keys(c.valueLabels ?? {})]
  return [...new Set(all.filter((v): v is string => typeof v === 'string' && (CSS_WIDE_KEYWORDS as readonly string[]).includes(v.toLowerCase())))]
}

/** Each type's value grammar (Appendix C), or null when the values obey it. A toggle is on/off; a
 *  stepper is a run of ascending consecutive integers ("small integer ranges" — ruling R-18 makes an
 *  item count a number); a swatch row offers the pack's roles; the rest are kebab words. */
function valueGrammar(type: string, values: readonly string[]): string | null {
  // JSON can carry 2 or true, and a pattern test reads either as its text: "2" passes a stepper, "true" a word
  if (values.some((v) => typeof v !== 'string')) return 'every value is a string — "2", never 2.'
  switch (type) {
    case 'toggle':
      return values.length === 2 && values.includes('on') && values.includes('off') ? null : 'a toggle offers exactly on and off.'
    case 'stepper':
      return values.every((v, i) => /^(0|[1-9][0-9]*)$/.test(v) && (i === 0 || Number(v) === Number(values[i - 1]) + 1))
        ? null
        : 'a stepper offers ascending consecutive integers, "2 · 3 · 4" — never a unit, and never a gap.'
    case 'swatch-row':
      return values.every((v) => (BACKGROUND_ROLES as readonly string[]).includes(v))
        ? null
        : `a swatch row offers the pack's roles (${BACKGROUND_ROLES.join(' · ')}) and never a colour.`
    default:
      return values.every((v) => CONTROL_WORD_RE.test(v)) ? null : 'a named value is a lowercase kebab word — no unit, no hex, no spaces.'
  }
}

/** R-7's legal targets, in one sentence: the standard templates, `ROUTE_TEMPLATE_TARGET` for every Routes Manager template
 *  (Story 7.16b, DW-126), and a custom file by its own name — how a membership page is named (A30). */
const LEGAL_TARGETS = `${COMPILE_TARGETS.join(' · ')} · ${ROUTE_TEMPLATE_TARGET} (every Routes Manager template) · a custom file by its own name (the membership pages: ${MEMBERSHIP_FILES.join(', ')})`

/** DW-186 (R-124), review 5.24c: the names and labels Member visibility goes by — the editor says "Show to" (R-170), the
 *  doc field is `memberVisibility`, the ledger says "Member visibility" — refused as a control under any of them. */
const MEMBER_VISIBILITY_NAMES = new Set(['member-visibility', 'membervisibility', 'show-to', 'shown-to', 'visible-to', 'visibility'])
const MEMBER_VISIBILITY_LABELS = new Set(['member visibility', 'show to', 'shown to', 'visible to', 'visibility'])

/** STORY 9.1a — the declaration pieces A1 is the first to need, each refused when malformed (`docs/section-authoring.md`):
 *  a labelled group of toggles (`set`), a stepper's cap and its reason (`cap`), a standing control (`standing`) and a control
 *  offered only on a project that ships both modes (`modes`). */
function declarationPieces(schema: readonly ControlDef[]): Failure[] {
  const out: Failure[] = []
  const sets = new Map<string, number>()
  schema.forEach((c, i) => {
    if (c.set !== undefined) {
      if (c.type !== 'toggle' || typeof c.set !== 'string' || c.set.trim() === '') {
        push(out, 'control-set', `control "${c.name}" names the group ${JSON.stringify(c.set)} — a labelled group holds toggles, one per thing, under a name in words (P0·4a, A1 spec §0·9).`)
      } else {
        const last = sets.get(c.set)
        if (last !== undefined && last !== i - 1) push(out, 'control-set', `control "${c.name}" is in the group "${c.set}" and is not declared beside the rest of it — a labelled group is drawn as one block, its name above its switches (A1 spec §0·9).`)
        sets.set(c.set, i)
      }
    }
    if (c.cap !== undefined && (c.type !== 'stepper' || typeof c.cap !== 'string' || c.cap.trim() === '')) {
      push(out, 'control-cap-reason', `control "${c.name}" declares a cap ${JSON.stringify(c.cap)} — a cap is a stepper's, and its reason is a sentence the panel prints under it (Part A·A5).`)
    }
    if (c.standing !== undefined && (typeof c.standing !== 'string' || c.standing.trim() === '')) {
      push(out, 'control-standing', `control "${c.name}" declares standing ${JSON.stringify(c.standing)} — a standing control names, in the tag the frame draws beside its label, where it stands ("ALL HEADERS").`)
    }
    if (c.note !== undefined && (typeof c.note !== 'string' || c.note.trim() === '')) {
      push(out, 'control-note', `control "${c.name}" declares an empty note — a note is the sentence the frame draws under the row.`)
    } else if (typeof c.note === 'string' && c.note.split('**').length % 2 === 0) {
      push(out, 'control-note', `control "${c.name}" opens a bold word with ** and never closes it — the panel would set the rest of the note in bold.`)
    }
    if (c.modes !== undefined && c.modes !== 'both') {
      push(out, 'control-modes', `control "${c.name}" declares modes ${JSON.stringify(c.modes)} — "both" is the one value: the control is offered only when the project ships Light and Dark, and is absent otherwise.`)
    }
  })
  return out
}

export function validateDesignJson(design: DesignJson, markup?: string): Failure[] {
  const nulls = nullFailures('design.json', design)
  if (nulls.length > 0) return nulls
  const out: Failure[] = []
  const d = design as DesignJson & { id?: unknown; quickControls?: unknown }

  if (d.quickControls !== undefined) {
    push(out, 'quick-controls-withdrawn', 'design.json carries quickControls[], and there are no Quick Controls: nothing is pinned above the settings groups, and each control sits in the group it declares (R-113). Remove it, and give every control the group its role names.')
  }
  if (d.id !== undefined) {
    push(out, 'id-authored', 'design.json carries an id. Identity is {categoryId}/{n}, taken from the directory path (AD-2) — an authored id is a second source that can disagree with it.')
  }
  if (d.tier !== 'free' && d.tier !== 'pro') {
    push(out, 'bad-tier', `tier must be "free" or "pro" — got ${JSON.stringify(d.tier)}`)
  }
  // Story 5.11's review (2026-09-20): a misspelt surface would assemble clean and make its own one-design ring, silently
  if (d.surface !== undefined && !(SURFACES as readonly unknown[]).includes(d.surface)) {
    push(out, 'bad-surface', `surface, when declared, must be one of ${SURFACES.join(' · ')} (A30's three membership canvases) — got ${JSON.stringify(d.surface)}`)
  }

  const contexts = Array.isArray(d.bindingContext) ? d.bindingContext : []
  if (!Array.isArray(d.bindingContext) || contexts.length === 0) {
    push(out, 'binding-context-missing', 'bindingContext is a SET, not a scalar — `sections-inventory.md` already declares them as sets ("bindingContext: tags (+ posts on the designs that show them)"), and FR-D12/D13 filter by intersection, which a set answers and a scalar cannot.')
  }
  if (new Set(contexts).size !== contexts.length) {
    push(out, 'duplicate-context', 'bindingContext lists a value twice — it is a set.')
  }
  for (const c of contexts as readonly string[]) {
    if (!(BINDING_CONTEXTS as readonly string[]).includes(c)) {
      const extra = c === 'page'
        ? ' There is deliberately no `page` value: a page and a post are the SAME resource, and what differs is the product, which compileTarget expresses (FR-G3).'
        : ''
      push(out, 'bad-binding-context', `bindingContext "${c}" is not one of the ten legal values: ${BINDING_CONTEXTS.join(' · ')}.${extra}`)
    }
  }

  const targets = Array.isArray(d.compileTarget) ? d.compileTarget : []
  if (targets.length === 0) {
    push(out, 'compile-target-missing', `compileTarget is a set and is required. \`any\` is withdrawn (R-7) — a design says where it may be placed, and the compiler refuses an illegal placement. Legal: ${LEGAL_TARGETS}.`)
  }
  if (new Set(targets).size !== targets.length) {
    push(out, 'duplicate-target', 'compileTarget lists a template twice — it is a set.')
  }
  for (const t of targets) {
    if (!isCompileTarget(t)) {
      push(out, 'bad-compile-target', `compileTarget "${t}" is not a template Inflozo emits. Legal: ${LEGAL_TARGETS}.`)
    }
  }
  // Story 5.20 — FR-H6: the paywall renders where `{{content}}` stops a post, so its partial is a place of its own and
  // no page: a design that compiles there compiles nowhere else (the category half is `validateDesign`'s)
  if (targets.includes(PAYWALL_TARGET) && targets.length > 1) {
    push(out, 'paywall-target', `compileTarget lists ${PAYWALL_TARGET} beside ${targets.filter((t) => t !== PAYWALL_TARGET).join(', ')}. The paywall renders where Ghost's {{content}} stops a post for a visitor who may not read it, so it is the paywall category's ONE target (FR-H6): a paywall design compiles to ${PAYWALL_TARGET} and nothing else.`)
  }

  /* STORY 5.10 — THE `bindingContext` HALF OF FR-D12'S FILTER, MADE LOUD RATHER THAN SILENT.
     The Section Picker offers a design only where its contexts really exist (`offeredOn`), and until this story
     nothing read `bindingContext` at run time at all. A design that fits none of its own targets would therefore
     vanish from every rail with no error anywhere — the worst failure that surface has. So it is refused HERE, at
     assembly, where the author reads it. The test is "none of its own targets", as the story frames it: a design
     that works on at least one template it declares is the author's own call. */
  /*  Only over the LEGAL values of each set: a `bindingContext` or a `compileTarget` this vocabulary does not know
      already has its own, louder failure above, and a second sentence about it would send the author the wrong way. */
  const legalContexts = (contexts as readonly string[]).filter((c) => (BINDING_CONTEXTS as readonly string[]).includes(c))
  const legalTargets = targets.filter(isCompileTarget)
  if (legalContexts.length > 0 && legalTargets.length > 0
    && !legalTargets.some((t) => legalContexts.some((c) => (CONTEXTS_BY_TARGET(t) as readonly string[]).includes(c)))) {
    push(out, 'context-unreachable', `this design binds ${legalContexts.join(' · ')} and compiles to ${legalTargets.join(', ')}, where none of those resources exists (appendix-b1-template-contexts.md §3, §5 and R-7). It would be offered on no canvas at all and vanish from the Section Picker silently (FR-D12).`)
  }

  // R-7 — compileTarget is a REFUSAL, not a hint. Both halves are decided at compile, never at run.
  // STORY 7.16c — R-7's "A29: `compileTarget` gains `custom-{name}.hbs` collection templates": the brace names every Routes
  // Manager template, and one a collection or channel lists paginates (F3), so it is a paginated target here. On a template
  // no route lists, the design is a SECONDARY feed, which leaves its pager out on both emitters (`core.ts`), so it never
  // emits `{{pagination}}` where Ghost has none. A membership file, named by its own file, never paginates. Story 7.16c's
  // review: and only a FEED (`posts` among its contexts) — a pager on a design that lists no posts is never a secondary
  // feed, so on a template no route lists it would reach the compiler's own R-7 refusal
  if (markup !== undefined && /\bdata-pagination\b/.test(markup)) {
    const feed = (contexts as readonly string[]).includes('posts')
    const illegal = targets.filter((t) => !PAGINATED_TARGETS.has(t) && !(t === ROUTE_TEMPLATE_TARGET && feed))
    if (illegal.length > 0) {
      push(out, 'pagination-target', `this design emits pagination and lists ${illegal.join(', ')} among its targets. {{pagination}} outside a paginated context is a FATAL render, not a warning (R-7). Paginated targets: ${[...PAGINATED_TARGETS, ROUTE_TEMPLATE_TARGET].join(', ')} (a Routes Manager template a collection or channel lists).`)
    }
  }
  const dataBindings = d.dataBindings ?? {}
  const keys = Object.keys(dataBindings)
  if (keys.length > 0) {
    const illegal = targets.filter((t) => GET_FORBIDDEN_TARGETS.has(t))
    if (illegal.length > 0) {
      push(out, 'get-target', `this design performs a {{#get}} and lists ${illegal.join(', ')} among its targets. An error page that queries the database compounds the outage it is reporting (R-7).`)
    }
  }
  for (const k of keys) out.push(...validateDataBinding(k, dataBindings[k]!))

  const schema: ControlDef[] = Array.isArray(d.controlSchema) ? d.controlSchema : []
  // DW-227 (Story 5.24a, R-175) — NO CAROUSEL MOVES BY ITSELF. `carousel`'s registry row waits for a press
  // (`movesByItself: false`), so a carousel that turned its own slides would hold still while designing with no PAUSED
  // chip; and every carousel the export draws refuses autoplay (A14's and A19 #15's refusals are owner-ratified).
  if (markup !== undefined && /\bdata-module=["']carousel(?::\d+)?["']/.test(markup)) {
    for (const c of schema.filter((c) => /auto-?play|interval/i.test(`${c.name} ${c.label}`))) {
      push(out, 'carousel-autoplay', `control "${c.name}" offers a carousel autoplay, and no carousel moves by itself: carousel waits for a press, so an autoplaying one would hold still while designing with no PAUSED chip (R-175, DW-227). Every carousel in the export refuses autoplay — raise it with the owner before building one.`)
    }
  }
  const seen = new Set<string>()
  // STORY 9.1a — a STANDING control (Search) sits outside the count, like the Design picker (A1 spec §0·4)
  const counted = schema.filter((c) => c.standing === undefined).length
  if (counted > CONTROL_CAP) {
    push(out, 'control-cap', `controlSchema declares ${counted} controls, and one design offers at most ${CONTROL_CAP} of its own (FR-F3). The universal controls, a standing control and the Data group are not counted; split the design, or drop the controls a reader would least miss.`)
  }
  out.push(...declarationPieces(schema))
  for (const c of schema) {
    if (!CONTROL_NAME_RE.test(c.name)) {
      push(out, 'bad-control-name', `control "${c.name}" is not a kebab-case name — it writes data-${c.name} on the section root (AD-3).`)
    } else if (DIRECTIVES[`data-${c.name}`] !== undefined || FOREIGN_ATTR_RE.test(c.name)) {
      push(out, 'bad-control-name', `control "${c.name}" would write data-${c.name}, which is a directive, or an attribute the page or Ghost owns (Portal binds data-members-signout to signing the reader out) — a control's attribute must mean nothing but the control (AD-3).`)
    }
    if (MEMBER_VISIBILITY_NAMES.has(c.name.replace(/_/g, '-').toLowerCase()) || (typeof c.label === 'string' && MEMBER_VISIBILITY_LABELS.has(c.label.trim().replace(/\s+/g, ' ').toLowerCase()))) {
      push(out, 'member-visibility-control', `control "${c.name}" is Member visibility, which is not a control (R-124): who a section is shown to is stored on the placed section and gates its root on both emitters; declared here it would write a second data-member-visibility nothing reads.`)
    }
    if (UNIVERSAL_CONTROLS.includes(c.name)) {
      push(out, 'universal-control-redeclared', `control "${c.name}" is one of the three universal controls. They are declared once, never per design, and a design may narrow a universal's VALUES with a stated reason but may never rename, reinvent or redeclare one (R-23).`)
    }
    if (seen.has(c.name)) push(out, 'duplicate-control', `controlSchema declares "${c.name}" twice.`)
    seen.add(c.name)
    const typed = (CONTROL_TYPES as readonly string[]).includes(c.type)
    if (!typed) {
      push(out, 'control-type', `control "${c.name}" has type ${JSON.stringify(c.type)}, which is not in the closed vocabulary: ${CONTROL_TYPES.join(' · ')} (Appendix C). A content editor — text, a link, a picture, an icon, a date, a list — is a contentSchema prop, not a control.`)
    }
    if (typeof c.label !== 'string' || c.label.trim() === '') {
      push(out, 'control-label', `control "${c.name}" has no label — the panel prints a row title in words, and a control with none is a name only an author can read.`)
    }
    if (!(CONTROL_GROUPS as readonly string[]).includes(c.group)) {
      push(out, 'control-group', `control "${c.name}" names group ${JSON.stringify(c.group)}${c.group === ('arrangement' as string) ? ', which is Layout now' : c.group === ('data' as string) ? ' — the Data group holds a declared query\'s rows, so a choice of which Ghost content fills the section is a dataBindings entry, never a control' : ''}. A design's own control sits in the group its role names (R-113): content — what the section shows; layout — where things sit; style — how it looks; settings — Section Settings, only for what fits none of those, such as how the section behaves.`)
    }
    const words = cssWideIn(c)
    if (words.length > 0) {
      push(out, 'css-wide-keyword', `control "${c.name}" carries ${words.map((w) => JSON.stringify(w)).join(', ')}. No Inherit and no other CSS-wide word anywhere at section level (FR-F2, R-23) — a control's values are the design's own named choices.`)
    }
    if (!Array.isArray(c.values) || c.values.length === 0) {
      push(out, 'control-open-valued', `control "${c.name}" declares no values. Every control is CLOSED-valued — no free text, no units, no hex outside the Style Pack — which is what makes the data-attribute selector viable at all (§7.3).`)
      continue
    }
    if (!c.values.includes(c.default)) {
      push(out, 'control-default', `control "${c.name}" defaults to ${JSON.stringify(c.default)}, which is not among its values.`)
    }
    const grammar = typed ? valueGrammar(c.type, c.values) : null
    if (grammar !== null) {
      push(out, 'control-values', `control "${c.name}" (${c.type}) offers ${c.values.map((v) => JSON.stringify(v)).join(' · ')} — ${grammar}`)
    }
    // only over values that passed their grammar: junk (a number, a hex) is `control-values`' refusal, not a pill's
    const pills = c.type === 'segmented' && grammar === null ? pillRefusal(c.values.map((v) => valueWords(c.valueLabels, v))) : null
    if (pills !== null) {
      push(out, 'pill-words', `control "${c.name}" is drawn as pills, and ${pills}. Pills are for short choices — two to four values, each at most ${PILL_CHARS} characters and fitting its pill in the panel; a longer choice is a named-select, a dropdown (R-114).`)
    }
    for (const k of Object.keys(c.valueLabels ?? {})) {
      if (!c.values.includes(k)) {
        push(out, 'value-label-unknown', `control "${c.name}" labels ${JSON.stringify(k)}, which is not one of its values — a label for a value nobody can pick is a typo.`)
      }
    }
    if (c.disabledBy !== undefined && (c.disabledBy.reason ?? '') === '') {
      push(out, 'dependency-without-reason', `control "${c.name}" is disabled by "${c.disabledBy.control}" with no reason. The reason is part of the schema (R-33) so the sidebar can print it in the helper-caption slot — greyed with the reason shown, never hidden.`)
    }
    if (c.disabledBy !== undefined && !c.values.includes(c.disabledBy.inForce)) {
      push(out, 'dependency-in-force', `control "${c.name}" names ${JSON.stringify(c.disabledBy.inForce)} as the value in force while it is greyed, and that is not one of its values. What renders while a control is switched off is always one of its own values.`)
    }
  }
  for (const c of schema) {
    if (c.disabledBy === undefined) continue
    if (c.disabledBy.control === c.name) {
      push(out, 'dependency-self', `control "${c.name}" is disabled by itself.`)
      continue
    }
    const other = schema.find((x) => x.name === c.disabledBy?.control)
    if (other === undefined) {
      push(out, 'dependency-unknown', `control "${c.name}" names "${c.disabledBy.control}" as the control that disables it, and this design declares no such control.`)
    } else if (Array.isArray(other.values) && !other.values.includes(c.disabledBy.whenValue)) {
      push(out, 'dependency-value', `control "${c.name}" is disabled when "${other.name}" is ${JSON.stringify(c.disabledBy.whenValue)}, which is not among ${other.name}'s values — the greyed-with-reason state could never fire.`)
    }
  }
  // A cycle of two or more: each control's value in force would wait on the other's, forever. A
  // self-dependency is refused above by its own name.
  const reported = new Set<string>()
  const circled = new Set<string>()
  for (const c of schema) {
    const path: string[] = []
    for (let at: ControlDef | undefined = c; at?.disabledBy !== undefined && at.disabledBy.control !== at.name; at = schema.find((x) => x.name === at?.disabledBy?.control)) {
      if (path.includes(at.name)) {
        const loop = path.slice(path.indexOf(at.name))
        const key = [...loop].sort().join(' ')
        if (!reported.has(key)) {
          reported.add(key)
          for (const n of loop) circled.add(n)
          push(out, 'dependency-cycle', `controls ${loop.join(' → ')} → ${at.name} disable each other in a circle — no value in force can be decided for any of them.`)
        }
        break
      }
      path.push(at.name)
    }
  }
  // R-113: inside one group the panel draws a design's controls in declaration order, so the setting that greys a
  // row must come first, or its reason points at a row the reader has not reached. Across groups the panel's group
  // order decides, and nothing here can reorder it.
  for (const c of schema) {
    const other = schema.find((x) => x.name === c.disabledBy?.control)
    if (other === undefined || other === c || other.group !== c.group || circled.has(c.name)) continue
    if (schema.indexOf(other) > schema.indexOf(c)) {
      push(out, 'dependency-order', `control "${c.name}" is greyed by "${other.name}" and declared before it in the ${c.group} group. Declare "${other.name}" first: the panel draws a group's controls in the order they are declared, so the setting that greys a row sits above it and the reason reads in order (R-113).`)
    }
  }

  // R-23: a design narrows a universal's VALUES, with a reason, and never renames or adds one.
  for (const [name, n] of Object.entries(d.universals ?? {})) {
    const u = UNIVERSALS.find((x) => x.name === name)
    if (u === undefined) {
      push(out, 'universal-unknown', `universals names "${name}", which is not a universal control (${UNIVERSAL_CONTROLS.join(', ')}). They are declared once, and a design narrows one — it never renames or adds one (R-23).`)
      continue
    }
    const values = Array.isArray(n.values) ? n.values : []
    const words = [...values, n.default].filter((v) => (CSS_WIDE_KEYWORDS as readonly (string | undefined)[]).includes(v))
    if (words.length > 0) {
      push(out, 'css-wide-keyword', `universals.${name} carries ${words.map((w) => JSON.stringify(w)).join(', ')} — there is no Inherit value anywhere (R-23).`)
    }
    const extra = values.filter((v) => !u.values.includes(v))
    if (!Array.isArray(n.values) || extra.length > 0 || new Set(values).size !== values.length) {
      push(out, 'universal-narrowing', `universals.${name} offers ${extra.length > 0 ? extra.map((v) => JSON.stringify(v)).join(', ') : 'a list that is not a set'}, and ${u.label} offers only ${u.values.join(' · ')}. A design offers FEWER of a universal's values, never others (R-23; for Background role, R-103).`)
    }
    if (typeof n.reason !== 'string' || n.reason.trim() === '') {
      push(out, 'universal-reason', `universals.${name} narrows ${u.label} with no reason. The panel prints why at the control (R-23) — a narrowed row with no sentence reads as a bug.`)
    }
    if (values.length > 0) {
      const dflt = n.default ?? u.default
      if (!values.includes(dflt)) {
        push(out, 'universal-default', n.default === undefined
          ? `universals.${name} drops ${u.label}'s default "${u.default}" and names no other — say which offered value a new section starts on.`
          : `universals.${name} defaults to ${JSON.stringify(n.default)}, which it does not offer.`)
      }
    } else if (n.default !== undefined) {
      push(out, 'universal-default', `universals.${name} is R-103's no-value lock and names a default ${JSON.stringify(n.default)} — a lock with nothing marked has no value in force at all.`)
    }
  }
  for (const a of Array.isArray(d.absent) ? d.absent : []) {
    if (!(SIDEBAR_GROUPS as readonly string[]).includes(a?.group) || typeof a?.note !== 'string' || a.note.trim() === '') {
      push(out, 'absent-note', `an absent note must name the group it sits in (${SIDEBAR_GROUPS.join(' · ')}) and say, in a sentence, why the control could never act here (P0-0) — got ${JSON.stringify(a)}.`)
    }
  }

  // STORY 7.27b — FR-J14's control map, its SHAPE alone: what a release may leave and where it goes is held across the releases'
  // commits by `tools/check-library-release.mjs` (`contract.ts`' `schemaFailures`), which only history can see
  if (d.migrations !== undefined) {
    const isMap = (m: unknown): boolean => {
      const x = m as { control?: unknown; to?: unknown; values?: unknown } | null
      if (x === null || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).some((k) => k !== 'control' && k !== 'to' && k !== 'values')) return false
      if (typeof x.control !== 'string' || x.control === '') return false
      if (x.to !== undefined && x.to !== null && (typeof x.to !== 'string' || x.to === '')) return false
      if (x.values === undefined) return x.to !== undefined
      // a dropped control carries no value anywhere, so `to: null` takes no `values`
      return x.to !== null && typeof x.values === 'object' && x.values !== null && !Array.isArray(x.values)
        && Object.keys(x.values).length > 0 && Object.values(x.values).every((v) => typeof v === 'string' && v !== '')
    }
    if (!Array.isArray(d.migrations) || !d.migrations.every(isMap)) {
      push(out, 'migrations-shape', `migrations is a list of { control, to?, values? } — \`to\` a control name (a rename) or null (dropped), \`values\` an { old: new } map (a re-value, never beside \`to: null\`), and at least one of the two (Story 7.27b, FR-J14) — got ${JSON.stringify(d.migrations)}.`)
    }
  }

  if (typeof d.previewSeed !== 'string' || d.previewSeed === '') {
    push(out, 'preview-seed-missing', 'previewSeed is required — the Section Picker renders every design from it.')
  } else if (d.previewSeed !== ORBIT_WEEKLY_SEED) {
    push(out, 'preview-seed-unbundled', `previewSeed ${JSON.stringify(d.previewSeed)} is not a bundled dataset — the only one is "${ORBIT_WEEKLY_SEED}" (FR-H3), and a seed that resolves to nothing previews nothing (DW-104).`)
  }
  if (d.ghostCompat === undefined || typeof d.ghostCompat.minVersion !== 'string') {
    push(out, 'ghost-compat-missing', 'ghostCompat { minVersion, helpers[], deprecatedAt? } is required. It is authored WITH the design, never per Ghost release — which is what makes FR-C5\'s per-release verification a mechanical check rather than a standing editorial job.')
  } else {
    if (!/^\d+\.\d+\.\d+$/.test(d.ghostCompat.minVersion)) {
      push(out, 'bad-min-version', `ghostCompat.minVersion ${JSON.stringify(d.ghostCompat.minVersion)} is not a version (major.minor.patch) — FR-C5's watch compares it to a Ghost release.`)
    }
    if (!Array.isArray(d.ghostCompat.helpers) || !d.ghostCompat.helpers.every((h) => typeof h === 'string' && h !== '')) {
      push(out, 'ghost-compat-helpers', 'ghostCompat.helpers must be a list of helper names — the ones FR-C5 checks against each Ghost release.')
    }
  }
  // FR-G5: the tuple is the assertion's subject. Its five closed slots are checked by literal
  // match in `tools/tuple-check.py`; here every slot must at least be present and non-empty.
  const DESCRIPTOR_SLOTS = ['archetype', 'containment', 'ground', 'itemCount', 'mediaPlacement', 'emphasis'] as const
  const missingSlots = DESCRIPTOR_SLOTS.filter((k) => typeof d.descriptor?.[k] !== 'string' || d.descriptor[k] === '')
  if (missingSlots.length > 0) {
    push(out, 'descriptor-missing', `the structural descriptor tuple is required (FR-G5) and ${missingSlots.join(', ')} ${missingSlots.length === 1 ? 'is' : 'are'} missing — no two designs in a category may share one, and the assertion is over the tuple, never over the English line beside the design's name.`)
  }

  return out
}

// ─── content.json ────────────────────────────────────────────────────────────

/** `icons` is the library's icon lookup (`@inflozo/library/icons`), handed in so this module never
 *  imports the drawings. Without it an icon default is checked for shape only. */
export function validateCategoryContent(content: CategoryContent, icons?: IconLookup): Failure[] {
  const nulls = nullFailures('content.json', content)
  if (nulls.length > 0) return nulls
  const out: Failure[] = []
  if (!/^[a-z][a-z0-9]*$/.test(content.category ?? '')) {
    push(out, 'bad-category', `"${content.category}" is not a category id.`)
  }
  /* Story 5.10 — the category's DISPLAY NAME, which the Section Picker's rail is built from. Required, and never the
     bare id: a rail row reading "a17" is the drift a second list would have caused, arriving by another door. */
  const title = content.title
  if (typeof title !== 'string' || title.trim() === '' || title.trim() === content.category) {
    push(out, 'category-title', `content.json for ${content.category} needs a title — the category's display name as the export's roster prints it ("Post Grids" for a17). The Section Picker's rail is built from it (FR-D12), and the id is not a name.`)
  }
  const props = content.props ?? {}
  for (const [path, prop] of Object.entries(props)) {
    for (const t of prop.tokens ?? []) {
      if (t === PAGE_NUMBER) {
        // R-182 (Story 5.16a): the one token that is not per-prop. Declaring it is not wrong so much as
        // redundant, and a redundant declaration is how a second, drifting list starts.
        push(out, 'bad-inline-token', `prop "${path}" declares the inline token {${PAGE_NUMBER}}. It is never declared: EVERY text and richtext prop accepts it already, because it is the one token that is not per-prop (R-182 amending R-27). Remove it from "tokens" — the field offers it wherever R-186 allows, with no declaration at all.`)
      } else if (!(INLINE_TOKENS as readonly string[]).includes(t)) {
        push(out, 'bad-inline-token', `prop "${path}" declares the inline token {${t}}, which is not in the closed set (${INLINE_TOKENS.join(', ')}). A prop declares exactly which tokens it accepts and anything else in braces stays LITERAL TEXT — an allow-list by construction, never a general substitution pass (R-27).`)
      } else if (PLACEHOLDERS[t] === undefined) {
        // R-185 (the owner, 2026-09-23): the `{}` menu shows each placeholder's one line, so a placeholder
        // with no line is a row that explains nothing. This refusal is what keeps "for all future
        // placeholders" true — a later story cannot add one the menu cannot explain.
        push(out, 'no-placeholder-description', `prop "${path}" declares the inline token {${t}}, which has no one-line description in PLACEHOLDERS (vocabulary.ts). Every placeholder the {} menu lists carries a line saying what it does, so a token without one cannot ship (R-185).`)
      }
    }
    if (prop.tokens !== undefined && prop.type !== 'text' && prop.type !== 'richtext') {
      push(out, 'tokens-on-non-text', `prop "${path}" is ${prop.type} and declares inline tokens. Only text is substituted into (R-27).`)
    }
    if (prop.marks !== undefined && prop.type !== 'richtext') {
      push(out, 'marks-on-plain-prop', `prop "${path}" is ${prop.type} and declares marks. Only a richtext prop carries a mark allow-list (AD-4).`)
    }
    // Story 5.3 — FR-D4's limit: on the two text editors only, a positive whole number, and never below the words the
    // design itself starts with (an authored default longer than it could never be typed back)
    if (prop.maxChars !== undefined) {
      if (prop.type !== 'text' && prop.type !== 'richtext') {
        push(out, 'max-chars-type', `prop "${path}" is ${prop.type} and declares maxChars. Only a text or richtext prop is typed into, so only one has a character limit (FR-D4).`)
      } else if (!Number.isInteger(prop.maxChars) || prop.maxChars < 1) {
        push(out, 'max-chars-value', `prop "${path}" declares maxChars ${JSON.stringify(prop.maxChars)} — a character limit is a whole number of at least 1.`)
      } else {
        const words = typeof prop.default === 'string' ? prop.default : typeof prop.default === 'object' && prop.default !== null && typeof (prop.default as { text?: unknown }).text === 'string' ? (prop.default as { text: string }).text : ''
        if (words.length > prop.maxChars) {
          push(out, 'max-chars-default', `prop "${path}" defaults to ${words.length} characters and holds ${prop.maxChars}. The design's own words must fit the limit a customer is held to.`)
        }
        // a catalog-linked prop starts from the catalog's words (S6), which the editor reads as its first text: longer
        // than the limit, every keystroke would be refused (review, 2026-09-18)
        const linked = typeof prop.catalog === 'string' && Object.prototype.hasOwnProperty.call(CATALOG.keys, prop.catalog) ? CATALOG.keys[prop.catalog]?.en : undefined
        if (linked !== undefined && linked.length > prop.maxChars) {
          push(out, 'max-chars-catalog', `prop "${path}" starts from the catalog's "${linked}" (${linked.length} characters) and holds ${prop.maxChars}. The words a field starts with must fit the limit a customer is held to.`)
        }
      }
    }
    for (const m of prop.marks ?? []) {
      if (!(MARKS as readonly string[]).includes(m)) {
        push(out, 'bad-mark', `prop "${path}" allows the mark "${m}", which is not one of AD-4's four: ${MARKS.join(' · ')}.`)
      }
    }
    // STORY 9.1a — an item may hold a list of its own (a menu child's grandchildren, two levels): every list the path
    // passes through is a declared array
    for (let at = path.indexOf('[]'); at !== -1; at = path.indexOf('[]', at + 2)) {
      const parent = path.slice(0, at)
      if (props[parent]?.type !== 'array') {
        push(out, 'orphan-item-prop', `prop "${path}" is an item of "${parent}", and "${parent}" is not declared as an array prop.`)
        break
      }
    }
    if (prop.dark !== undefined && (prop.type !== 'image' || props[prop.dark]?.type !== 'image' || prop.dark === path)) {
      push(out, 'dark-image', `prop "${path}" names ${JSON.stringify(prop.dark)} as its dark-ground picture — an image prop names another image prop of its category.`)
    }
    if (prop.type === 'switch' && typeof prop.default !== 'boolean') {
      push(out, 'switch-default', `prop "${path}" is a switch and defaults to ${JSON.stringify(prop.default)} — a switch starts on (true) or off (false).`)
    }
    if (typeof prop.label !== 'string' || prop.label.trim() === '') {
      push(out, 'prop-label', `prop "${path}" has no label — the panel titles every content field in words.`)
    }
    if (!(PROP_TYPES as readonly string[]).includes(prop.type)) {
      push(out, 'prop-type', `prop "${path}" has type ${JSON.stringify(prop.type)} — a content prop is one of ${PROP_TYPES.join(' · ')}.`)
    }
    const bounded = prop.min !== undefined || prop.max !== undefined || prop.atMin !== undefined || prop.atMax !== undefined || prop.item !== undefined
    if (bounded && prop.type !== 'array') {
      push(out, 'array-bounds', `prop "${path}" is ${prop.type} and declares list bounds. Only an array has items to count.`)
    } else if (prop.type === 'array') {
      const n = (v: unknown) => v === undefined || (Number.isInteger(v) && (v as number) >= 0)
      if (!n(prop.min) || !n(prop.max) || (prop.min !== undefined && prop.max !== undefined && prop.min > prop.max)
        || (prop.max !== undefined && prop.max < 1)
        || (Array.isArray(prop.default) && ((prop.min !== undefined && prop.default.length < prop.min) || (prop.max !== undefined && prop.default.length > prop.max)))) {
        push(out, 'array-bounds', `prop "${path}" declares min ${JSON.stringify(prop.min)} and max ${JSON.stringify(prop.max)} — whole numbers, the floor at or under the ceiling, and the starting items between them.`)
      }
      if ((prop.min !== undefined && prop.min > 0 && !(typeof prop.atMin === 'string' && prop.atMin.trim() !== ''))
        || (prop.max !== undefined && !(typeof prop.atMax === 'string' && prop.atMax.trim() !== ''))) {
        push(out, 'array-sentence', `prop "${path}" has a floor or a ceiling with no sentence. At the floor Remove answers with one (R-12); at the ceiling Add greys with one (P0-3) — each in the category's own words.`)
      }
    }
    if (prop.type === 'icon' && prop.default !== undefined
      && (typeof prop.default !== 'string' || (icons !== undefined ? icons(prop.default) === undefined : !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(prop.default)))) {
      push(out, 'icon-default', `prop "${path}" defaults to the icon ${JSON.stringify(prop.default)}, which is not in the vendored Tabler set (R-104) — an icon is a name from the set, outline or name-filled.`)
    }
    // Story 4.9 — S6: a text prop may take its initial value from a prop-marked catalog key
    const linked = catalogPropRefusal(path, prop)
    if (linked !== null) push(out, linked.code, linked.message)
    if (prop.type === 'date' && prop.default !== undefined && !isIsoDate(prop.default)) {
      push(out, 'date-default', `prop "${path}" defaults to ${JSON.stringify(prop.default)} — a date is the site's wall-clock day, YYYY-MM-DD, stored unconverted.`)
    }
    // a url default may be a link record (Story 4.5); its href is held to the same rule
    const href = typeof prop.default === 'object' && prop.default !== null ? (prop.default as { href?: unknown }).href : prop.default
    if (prop.type === 'url' && typeof href === 'string' && safeUrl(href) !== href) {
      push(out, 'unsafe-default-url', `prop "${path}" defaults to ${JSON.stringify(prop.default)}, which the scheme rule would reduce to # (AD-36 1). An authored default is not user input; write a real URL.`)
    }
    // a record default must name a destination the emitters will write (the runtime's `linkAttributes` rule, held here too)
    if (prop.type === 'url' && typeof prop.default === 'object' && prop.default !== null) {
      const d = prop.default as { href?: unknown; portal?: unknown; search?: unknown }
      const destination =
        d.portal !== undefined && d.portal !== null ? typeof d.portal === 'string' && Object.hasOwn(PORTAL_ACTIONS, d.portal)
        : d.search !== undefined && d.search !== null ? d.search === true
        : typeof d.href === 'string' && d.href.trim() !== ''
      if (!destination) {
        push(out, 'unset-default-link', `prop "${path}" defaults to ${JSON.stringify(prop.default)}, which names no destination — a Portal action is one of ${Object.keys(PORTAL_ACTIONS).join(' · ')}, search is true, or href is a URL — so both emitters would render it as an unset link (FR-F8).`)
      }
    }
  }
  // STORY 9.1a — P0·4's cards: each action's three audiences name a switch (Show), a text (Label) and a url (Link)
  for (const [name, a] of Object.entries(content.actions ?? {})) {
    if (typeof a.title !== 'string' || a.title.trim() === '') push(out, 'action-record', `action "${name}" has no title — the card's name in words.`)
    for (const audience of ACTION_AUDIENCES) {
      const st = (a as Record<string, unknown>)[audience] as { show?: unknown; label?: unknown; link?: unknown } | undefined
      const want: [string, unknown, string][] = [['show', st?.show, 'switch'], ['label', st?.label, 'text'], ['link', st?.link, 'url']]
      for (const [field, prop, type] of want) {
        if (typeof prop !== 'string' || props[prop]?.type !== type) {
          push(out, 'action-record', `action "${name}" names ${JSON.stringify(prop)} as its ${audience} ${field}, and that is not a ${type} prop of this category (P0·4: Show · Label · Link per audience).`)
        }
      }
    }
  }
  return out
}

// ─── the whole design ────────────────────────────────────────────────────────

/** STORY 9.1a (R-111) — a design's `navigation`: its `children` names an array of the category whose items carry `parent`,
 *  `label` and `url`, and its markup draws the menu with `data-helper="navigation"`. */
function navigationFailures(design: DesignJson, html: string, content?: CategoryContent): Failure[] {
  const nav = design.navigation
  if (nav === undefined) return []
  const out: Failure[] = []
  const props = content?.props ?? {}
  const list = typeof nav.children === 'string' ? nav.children : ''
  if (content !== undefined && (props[list]?.type !== 'array' || props[`${list}[].parent`]?.type !== 'text'
    || props[`${list}[].url`]?.type !== 'url' || props[`${list}[].label`] === undefined)) {
    push(out, 'navigation-children', `design.json's navigation names "${list}" for its authored children, and the category declares no such list — an array prop whose items carry parent (text, the Ghost item's URL), label and url (A1 spec §0·5).`)
  }
  if (!/\bdata-helper=["']navigation["']/.test(html)) {
    push(out, 'navigation-helper', 'design.json declares navigation and the markup draws no menu — the menu is `data-helper="navigation"`, which the compiler\'s own navigation partial renders (R-111).')
  }
  return out
}

export function validateDesign(input: {
  html: string
  design: DesignJson
  content?: CategoryContent
  /** the icon lookup, so an icon default is checked against the set (see `validateCategoryContent`) */
  icons?: IconLookup
  /** the design's `style.css`, so a rule selecting on a control is held to the controls this design declares */
  css?: string
}): Failure[] {
  const nulls = [...nullFailures('design.json', input.design), ...(input.content === undefined ? [] : nullFailures('content.json', input.content))]
  if (nulls.length > 0) return nulls
  const out = validateDesignJson(input.design, input.html)
  if (input.content !== undefined) out.push(...validateCategoryContent(input.content, input.icons))
  out.push(...navigationFailures(input.design, input.html, input.content))
  // Story 5.20 — FR-H6, the category half of `paywall-target`: the partial is the paywall category's, and the paywall
  // category compiles to it alone (the other half — nothing beside it — is `validateDesignJson`'s)
  const category = input.content?.category
  const targets = Array.isArray(input.design.compileTarget) ? input.design.compileTarget : []
  const paywallCategory = category !== undefined && (PAYWALL_CATEGORIES as readonly string[]).includes(category)
  if (category !== undefined && targets.includes(PAYWALL_TARGET) && !paywallCategory) {
    push(out, 'paywall-target', `a ${category} design compiles to ${PAYWALL_TARGET}, which is the paywall category's one target (FR-H6) — Ghost renders it where a post stops for a visitor who may not read it, and only a paywall design (${PAYWALL_CATEGORIES.join(' · ')}) is drawn for that place. Remove it from compileTarget.`)
  }
  // (a paywall listing the partial BESIDE another target is already refused above, by `validateDesignJson`)
  if (paywallCategory && !targets.includes(PAYWALL_TARGET)) {
    push(out, 'paywall-target', `a ${category} design is a paywall, and a paywall compiles to ${PAYWALL_TARGET} and nothing else (FR-H6) — got ${targets.join(', ') || 'no target'}.`)
  }
  const schema = Array.isArray(input.design.controlSchema) ? input.design.controlSchema : []
  // The markup check is handed the VALUES each control offers, universals narrowed — the one
  // declaration the sidebar and the emitters read (FR-F7), rather than names alone.
  const controlValues: Record<string, readonly string[]> = Object.fromEntries(schema.map((c) => [c.name, Array.isArray(c.values) ? c.values : []]))
  for (const u of UNIVERSALS) {
    const n = input.design.universals?.[u.name]
    controlValues[u.name] = Array.isArray(n?.values) ? n.values : u.values
  }
  const markupOpts: MarkupOptions = { controls: schema.map((c) => c.name), controlValues }
  if (input.content !== undefined) markupOpts.content = input.content
  if (Array.isArray(input.design.compileTarget)) markupOpts.compileTarget = input.design.compileTarget
  if (input.design.dataBindings !== undefined) markupOpts.dataBindings = input.design.dataBindings
  out.push(...controlCharacters('index.html', input.html), ...(input.css === undefined ? [] : controlCharacters('style.css', input.css)))
  // content.json's strings reach the theme as user text (review): the same alphabet, every string value, by JSON line
  if (input.content !== undefined) out.push(...controlCharacters('content.json', JSON.stringify(input.content, null, 2).replace(/\\t/g, '\t')))
  out.push(...validateMarkup(input.html, markupOpts))
  if (input.css !== undefined) out.push(...validateStylesheet(input.css, controlValues))
  // Story 6.5 — the authoring rule a dark override reaches a visitor through (AD-30, amended)
  if (input.css !== undefined) {
    for (const r of modeScopedRules(input.css, rootClassOf(input.html), modeScopedOffers(schema, input.design.universals)).refusals) push(out, 'mode-scoped-rule', r)
  }
  out.push(...darkCapabilityFailures(input.design, controlValues, input.css))
  return out
}

/** The attribute selectors a stylesheet writes, read in ONE pass the way CSS tokenizes, so every character is read
 *  once whatever the input: a comment runs to its close or the end; a string to its quote, an unescaped newline or the
 *  end, a backslash taking the next character (a line continuation too); `[` reads a namespace, a name, an operator, a
 *  value and a flag — and where that stops short, the scan resumes where it stopped, because nothing it read (spaces,
 *  name characters, an operator, a string) can hold another `[`. A CSS escape is decoded: up to six hex digits and
 *  one space is a code point (0, a surrogate or past U+10FFFF is U+FFFD), any other character is itself. */
export function attributeSelectors(css: string): { text: string; name: string; op?: string; value?: string; flag?: string }[] {
  const out: { text: string; name: string; op?: string; value?: string; flag?: string }[] = []
  const n = css.length
  const at = (i: number) => css.charAt(i)
  const isHex = (c: string) => /^[0-9a-fA-F]$/.test(c)
  const isSpace = (c: string) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f'
  const escape = (i: number): [string, number] => {
    if (i + 1 >= n) return ['�', n]
    if (!isHex(at(i + 1))) return [at(i + 1), i + 2]
    let k = i + 1
    while (k < n && k - (i + 1) < 6 && isHex(at(k))) k++
    const cp = parseInt(css.slice(i + 1, k), 16)
    if (k < n && isSpace(at(k))) k++
    return [cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '�' : String.fromCodePoint(cp), k]
  }
  const ident = (i: number): [string, number] => {
    let v = ''
    while (i < n) {
      const c = at(i)
      if (c === '\\' && at(i + 1) !== '\n') { const [e, j] = escape(i); v += e; i = j }
      else if (/^[\w-]$/.test(c) || c > '\x7f') { v += c; i++ }
      else break
    }
    return [v, i]
  }
  const string = (i: number): [string, number, boolean] => {
    const quote = at(i)
    let v = ''
    for (i++; i < n; ) {
      const c = at(i)
      if (c === quote) return [v, i + 1, true]
      if (c === '\n') return [v, i, false]
      if (c === '\\') {
        if (at(i + 1) === '\n') { i += 2; continue }
        const [e, j] = escape(i); v += e; i = j; continue
      }
      v += c; i++
    }
    return [v, n, false]
  }
  const spaces = (i: number) => { while (i < n && isSpace(at(i))) i++; return i }
  let i = 0
  while (i < n) {
    const c = at(i)
    if (c === '/' && at(i + 1) === '*') { const close = css.indexOf('*/', i + 2); i = close === -1 ? n : close + 2; continue }
    if (c === '"' || c === "'") { i = string(i)[1]; continue }
    if (c !== '[') { i++; continue }
    const from = i
    let j = spaces(i + 1)
    // a namespace — `*|`, `|`, or a name then `|` that is not `|=` — or the attribute name itself
    if (at(j) === '*' && at(j + 1) === '|') j += 2
    else if (at(j) === '|' && at(j + 1) !== '=') j += 1
    let [name, k] = ident(j)
    if (name !== '' && at(k) === '|' && at(k + 1) !== '=') [name, k] = ident(k + 1)
    j = k
    if (!name.toLowerCase().startsWith('data-')) { i = Math.max(j, from + 1); continue }
    j = spaces(j)
    if (at(j) === ']') { out.push({ text: css.slice(from, j + 1), name: name.slice(5).toLowerCase() }); i = j + 1; continue }
    const op = at(j) === '=' ? '=' : '~|^$*'.includes(at(j)) && at(j) !== '' && at(j + 1) === '=' ? `${at(j)}=` : ''
    if (op === '') { i = Math.max(j, from + 1); continue }
    j = spaces(j + op.length)
    let value: string
    if (at(j) === '"' || at(j) === "'") {
      const [v, e, closed] = string(j)
      if (!closed) { i = Math.max(e, from + 1); continue }
      value = v; j = e
    } else {
      const [v, e] = ident(j)
      if (v === '') { i = Math.max(j, from + 1); continue }
      value = v; j = e
    }
    j = spaces(j)
    let flag: string | undefined
    if (/^[iIsS]$/.test(at(j)) && (isSpace(at(j + 1)) || at(j + 1) === ']')) { flag = at(j).toLowerCase(); j = spaces(j + 1) }
    if (at(j) !== ']') { i = Math.max(j, from + 1); continue }
    out.push({ text: css.slice(from, j + 1), name: name.slice(5).toLowerCase(), op, value, ...(flag === undefined ? {} : { flag }) })
    i = j + 1
  }
  return out
}

/** AD-3 from the stylesheet's side: every `[data-…]` a rule selects on names a control this design declares, or a
 *  universal, and matches a value it offers — so renaming a control cannot leave a rule behind that selects nothing, a
 *  setting that does nothing, with every other check green. An attribute no control can be named is not held here: a
 *  directive (Portal's form attributes stay on the page), and `FOREIGN_ATTR_RE`'s. ponytail: a rule on a directive the
 *  compiler consumes selects nothing live and is not refused; add that when a design writes one. */
function validateStylesheet(css: string, controlValues: Readonly<Record<string, readonly string[]>>): Failure[] {
  const out: Failure[] = []
  // Story 7.1 (review) — the theme serializer is render-neutral only under `white-space: normal` or `nowrap`, where a
  // whitespace run is one space or nothing; it writes `pre` and `textarea` verbatim and nothing else, so a `pre*` value
  // anywhere else would let a line break the formatter placed reach the page.
  for (const m of stripCssComments(css).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const [, prelude, body] = m as unknown as [string, string, string]
    const value = /white-space\s*:\s*(pre(?:-wrap|-line)?|break-spaces)\b/.exec(body)?.[1]
    if (value === undefined || prelude.trim().startsWith('@')) continue
    if (!prelude.split(',').every((sel) => /(?:^|[\s>+~])(?:pre|textarea)\b/.test(sel.trim()))) {
      push(out, 'white-space-pre', `style.css sets white-space: ${value} on "${prelude.trim()}" — the theme is formatted on the promise that text renders under normal or nowrap; only a pre or textarea may keep its whitespace (Story 7.1's formatting contract).`)
    }
  }
  // Story 7.13 — the compiler refuses `!important` in every rule a theme writes (`checkImportant`, FR-Q7: a designed card is
  // excluded, never overridden), so a design meets the rule here, at authoring, never at a customer's deploy
  if (/!\s*important/i.test(stripCssComments(css))) {
    push(out, 'stylesheet-important', "style.css carries !important — the compiler refuses it in every rule a theme writes (FR-Q7: Ghost's card styles are switched off, never overridden), so a design wins by the theme's stylesheet order alone.")
  }
  const said = new Set<string>()
  for (const { text, name, op, value, flag } of attributeSelectors(css)) {
    if (said.has(text)) continue
    said.add(text)
    // Story 6.5 — the token block's per-section hook (`darkOverrideCss`) is the emitters' alone
    if (name === 'instance') {
      push(out, 'instance-attribute', `style.css selects on ${text} — data-instance is the hook the emitters stamp on a section whose dark override the token block writes (darkOverrideCss); a design never selects on it.`)
      continue
    }
    // Story 7.11 — the site logo's stamp is the token block's dark logo rule's alone
    if (name === 'site-logo') {
      push(out, 'site-logo-attribute', `style.css selects on ${text} — data-site-logo is the stamp the emitters write on a picture of @site.logo, and the token block's dark logo rule draws the site's Dark logo there; a design never selects on it.`)
      continue
    }
    if (name === 'logo-dark') {
      push(out, 'site-logo-attribute', `style.css selects on ${text} — data-logo-dark is the stamp the emitters write on a design's own picture whose dark-ground picture is set, and the token block's dark logo rule draws that picture there; a design never selects on it.`)
      continue
    }
    const offered = Object.hasOwn(controlValues, name) ? controlValues[name] : undefined
    if (offered === undefined) {
      if (DIRECTIVES[`data-${name}`] !== undefined || FOREIGN_ATTR_RE.test(name)) continue
      push(out, 'stylesheet-control-undeclared', `style.css selects on ${text}, and this design declares no control named "${name}" — the stylesheet never selects on an attribute the design does not own (AD-3).`)
      continue
    }
    if (op === undefined || value === undefined) continue
    const fold = (v: string) => (flag === 'i' ? v.toLowerCase() : v)
    const want = fold(value)
    const matches: Record<string, (v: string) => boolean> = {
      '=': (v) => v === want,
      '~=': (v) => v.split(/\s+/).includes(want),
      '|=': (v) => v === want || v.startsWith(`${want}-`),
      '^=': (v) => want !== '' && v.startsWith(want),
      '$=': (v) => want !== '' && v.endsWith(want),
      '*=': (v) => want !== '' && v.includes(want),
    }
    if (!offered.some((v) => matches[op]!(fold(v)))) {
      push(out, 'stylesheet-control-value', `style.css selects on ${text}, which matches none of the values this design offers for "${name}": ${offered.join(' · ') || 'none'}.`)
    }
  }
  return out
}

// ─── Story 6.5 — the authoring rule a section's dark override reaches a visitor through (AD-30, amended; DW-195) ────

/** The section root's class: its markup's first element's first class, `null` when it has none. */
export function rootClassOf(html: string): string | null {
  const [root] = scanTags(html)
  const cls = root?.attrs.find(([k]) => k.toLowerCase() === 'class')?.[1].trim().split(/\s+/)[0]
  return cls === undefined || cls === '' ? null : cls
}

/** Every MODE-SCOPED control a design declares, by name, with the values it offers: the universals that take a dark
 *  override (`bg`, narrowed by the design) and its own controls declaring `darkOverride`. The DECLARATION decides, never
 *  the name (`controls.ts`' `scoped`). The validator and the runtime's `darkOverrideCss` both ask this. */
export function modeScopedOffers(
  controlSchema: readonly ControlDef[] | undefined,
  universals: DesignJson['universals'],
): Record<string, readonly string[]> {
  const out: Record<string, readonly string[]> = {}
  for (const c of Array.isArray(controlSchema) ? controlSchema : []) if (c.darkOverride === true && Array.isArray(c.values)) out[c.name] = c.values
  for (const u of UNIVERSALS) {
    if (u.darkOverride !== true) continue
    const n = universals?.[u.name]
    out[u.name] = (Array.isArray(n?.values) ? n.values : u.values).filter((v) => u.values.includes(v))
  }
  return out
}

/** One root rule's declarations, in source order: `[property, value]`. */
export type RootDeclarations = readonly (readonly [string, string])[]
export type ModeScopedRules = {
  /** per mode-scoped control, per value: that value's root rule — only rules that keep the rule are here */
  rules: ReadonlyMap<string, ReadonlyMap<string, RootDeclarations>>
  /** every way the stylesheet breaks the rule, one sentence each, naming the selector, the value or what it lacks */
  refusals: string[]
}

// A root rule's value is a token expression: names, `var(--…)`, `color-mix(…)`, lengths and percentages, `initial`.
// Nothing here can close the declaration, the rule or the `<style>` the token block is written into (AD-36), and no
// `!important` can make a per-section rule lose. ponytail: no `calc()` operator or string — widen when a design needs one.
const ROOT_VALUE_RE = /^[a-zA-Z0-9 .,%()-]+$/
/** …and its parentheses close in order (Story 6.5's Review): an unclosed `var(` copied into the token block would
 *  swallow the `;` and the `}` after it, and with them every later section's rule. */
function parensBalance(v: string): boolean {
  let depth = 0
  for (const c of v) if (c === '(') depth++; else if (c === ')' && --depth < 0) return false
  return depth === 0
}

/** THE AUTHORING RULE (AD-30, amended at Story 6.5 — what Epic 9 writes against), READ ONCE: a selector naming a
 *  mode-scoped control's attribute is exactly `.<root>[data-<name>="<value>"]` — the root's class and that one
 *  attribute, nothing before or after, one compound per rule, at the top level — and it declares custom properties only,
 *  each named `--<root>-…`, so it can never re-point a pack token. Where two or more values are offered, each has exactly
 *  one such rule and all declare the same property names, so a dark override replaces the whole set. A value that paints
 *  nothing declares its property `initial` and the reader falls back. Every other rule reads those properties and names
 *  no mode-scoped value.
 *
 *  That is what lets a section's dark override reach a visitor (DW-195): a shipped theme has ONE markup for both modes,
 *  so the dark value cannot be re-stamped as the canvas does — but its root rule's declarations can be written into the
 *  token block for that one section (`darkOverrideCss`, which reads them HERE and parses nothing of its own).
 *
 *  ONE PASS, linear in the stylesheet (`tools/check-snapshots.mjs` times the hostile inputs through every reader): a
 *  comment is dropped, a string skipped to its quote or its line's end, and each `{…}` closes the prelude before it. */
export function modeScopedRules(css: string, root: string | null, offered: Readonly<Record<string, readonly string[]>>): ModeScopedRules {
  const rules = new Map<string, Map<string, RootDeclarations>>()
  const refusals: string[] = []
  const names = Object.keys(offered)
  if (names.length === 0) return { rules, refusals }
  const bare = css.replace(/\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\[\s\S])*"?|'(?:[^'\\\n]|\\[\s\S])*'?/g, (m) => (m.startsWith('/*') ? ' ' : m))
  const n = bare.length
  // every style rule: its prelude, its body, and whether it sits inside an at-rule
  const found: { prelude: string; body: string; nested: boolean }[] = []
  const open: { prelude: string; from: number; at: boolean }[] = []
  let from = 0
  for (let i = 0; i < n; i++) {
    const c = bare.charAt(i)
    if (c === '"' || c === "'") {
      for (i++; i < n && bare.charAt(i) !== c && bare.charAt(i) !== '\n'; i++) if (bare.charAt(i) === '\\') i++
    } else if (c === '{') {
      const prelude = bare.slice(from, i).trim()
      open.push({ prelude, from: i + 1, at: prelude.startsWith('@') })
      from = i + 1
    } else if (c === '}') {
      const top = open.pop()
      if (top !== undefined && !top.at) found.push({ prelude: top.prelude, body: bare.slice(top.from, i), nested: open.length > 0 })
      from = i + 1
    } else if (c === ';' && (open.length === 0 || open[open.length - 1]?.at === true)) from = i + 1
  }
  // a rule the stylesheet never closes still applies in a browser, so it is still read (Story 6.5's Review)
  for (let k = open.length - 1; k >= 0; k--) {
    const top = open[k] as (typeof open)[number]
    if (!top.at) found.push({ prelude: top.prelude, body: bare.slice(top.from), nested: k > 0 })
  }
  const prefix = root === null ? null : `--${root}-`
  // a value whose rule was refused for what it declares is named once, never again as "no rule"
  const refused = new Set<string>()
  // every other rule, with the custom properties it declares — held against the mode-scoped sets below
  const others: { prelude: string; declares: string[] }[] = []
  for (const { prelude, body, nested } of found) {
    const scopedNames = attributeSelectors(prelude).map((a) => a.name).filter((a) => names.includes(a))
    if (scopedNames.length === 0) {
      others.push({ prelude, declares: body.split(';').map((d) => d.split(':')[0]?.trim() ?? '').filter((d) => d.startsWith('--')) })
      continue
    }
    const name = scopedNames[0] as string
    const shape = /^\.([\w-]+)\[data-([a-z0-9-]+)="([a-z0-9-]+)"\]$/.exec(prelude)
    if (root === null) { refusals.push(`${prelude} selects on data-${name}, and the markup's first element carries no class to be the root's — a mode-scoped control is selected on the root alone`); continue }
    if (nested) { refusals.push(`${prelude} selects on data-${name} inside another rule or an at-rule — a mode-scoped control's rule sits at the top level, one per value, so a dark override can replace it whole`); continue }
    if (shape === null || shape[1] !== root || shape[2] !== name) {
      refusals.push(`${prelude} selects on data-${name}, a mode-scoped control: its rule is exactly .${root}[data-${name}="<value>"], declaring the root's own custom properties, and every other rule reads them (AD-30) — a dark override reaches a visitor only through those properties`)
      continue
    }
    const value = shape[3] as string
    const declarations: [string, string][] = []
    let painted = false
    for (const d of body.split(';')) {
      if (d.trim() === '') continue
      const at = d.indexOf(':')
      const property = (at === -1 ? d : d.slice(0, at)).trim()
      const v = at === -1 ? '' : d.slice(at + 1).trim().replace(/\s+/g, ' ') // a value wrapped over two lines is one value
      if (prefix === null || !property.startsWith(prefix) || !/^--[\w-]+$/.test(property) || !ROOT_VALUE_RE.test(v) || !parensBalance(v)) {
        refusals.push(`${prelude} declares \`${d.trim()}\` — a mode-scoped root rule declares the root's own custom properties only, each named ${prefix ?? '--<root>-'}…, its value a token expression with its parentheses closed: a pack token re-pointed would recolour every panel and field that sits on its own fill`)
        painted = true
        continue
      }
      declarations.push([property, v])
    }
    if (painted) { refused.add(`${name}=${value}`); continue }
    if (!(offered[name] ?? []).includes(value)) continue // `stylesheet-control-value` names it
    const own = rules.get(name) ?? rules.set(name, new Map()).get(name)!
    if (own.has(value)) { refusals.push(`${prelude} is written twice — one rule per value, so a dark override replaces exactly one`); continue }
    own.set(value, declarations)
  }
  // ONE OWNER PER PROPERTY (Story 6.5's Review): the canvas resolves a clash by the cascade among the design's own rules,
  // the theme's per-section rule by its higher specificity — so a property two things declare can draw two looks. A
  // mode-scoped property belongs to ONE control, and no other rule declares it: every other rule reads it.
  const owner = new Map<string, string>()
  const shared = new Set<string>()
  for (const [name, byValue] of rules) for (const ds of byValue.values()) for (const [p] of ds) {
    const met = owner.get(p)
    if (met !== undefined && met !== name) { if (shared.has(p)) continue; shared.add(p); refusals.push(`${p} is declared by data-${met}'s rules and by data-${name}'s — a property belongs to one mode-scoped control, or a dark override of one would overwrite the other's`) }
    else owner.set(p, name)
  }
  for (const { prelude, declares } of others) for (const p of new Set(declares)) {
    if (owner.has(p)) refusals.push(`${prelude} declares ${p}, which data-${owner.get(p) as string}'s root rules state — every other rule READS a mode-scoped property and none declares it, or the canvas and a visitor's dark override would disagree on which wins`)
  }
  // UNEVEN GROUNDS: where a choice exists, every value states the same set
  for (const name of names) {
    const values = offered[name] ?? []
    if (values.length < 2) continue
    const own = rules.get(name) ?? new Map<string, RootDeclarations>()
    const union = [...new Set([...own.values()].flatMap((ds) => ds.map(([p]) => p)))]
    for (const value of values) {
      const ds = own.get(value)
      if (ds === undefined && refused.has(`${name}=${value}`)) continue
      if (ds === undefined) { refusals.push(`data-${name}="${value}" is offered and no .${root ?? '<root>'}[data-${name}="${value}"] rule states its properties — every offered value has one, so a dark override to it has something to write`); continue }
      const lacking = union.filter((p) => !ds.some(([q]) => q === p))
      if (lacking.length > 0) refusals.push(`.${root ?? '<root>'}[data-${name}="${value}"] lacks ${lacking.join(', ')} — every value of data-${name} declares the same properties, so an override replaces the whole set (a value that paints nothing declares one \`initial\`)`)
    }
  }
  return { rules, refusals }
}

/** What keeps `tokens` from being earned: the first colour literal a declaration's value writes, or the first mode the
 *  stylesheet names — null when there is neither. A comment or a string says nothing about either and is dropped first
 *  (a string's quotes stay, so `[data-mode=""]` still names the mode). A literal is a hex, or an `rgb`/`hsl`/`hwb`/`lab`/
 *  `lch`/`oklab`/`oklch`/`color()` call, anywhere in a value, a `var()` fallback included; `color-mix` over tokens and the
 *  keywords `transparent`, `currentcolor` and `inherit` are not literals, and neither is a `url(#fragment)`. A mode is
 *  also named by `light-dark()` and `color-scheme`, the two ways CSS selects on it without a selector. Each pattern reads its input once (the hostile
 *  inputs `tools/check-snapshots.mjs` times). ponytail: a named colour (`white`, `red`…) is not caught; add the list when a
 *  design writes one. */
/** A stylesheet's comments and strings, in ONE alternation, so a `/*` inside a string is no comment and a quote inside a
 *  comment opens no string. `untokened`, `stripCssComments` and the theme compiler's strip all read through it.
 *  DW-337 (Story 7.4): an UNQUOTED `url(…)` is read first, as CSS tokenizes it — to its `)`, no quote, bracket or space
 *  inside, an escape taking the next character — so the `/*` in `url(http://x/*\/y)` is the URL's and no comment's. A
 *  quoted URL is a string, as before. */
export const COMMENT_OR_STRING = /(?<![\w-])url\(\s*(?:[^\s"'()\\]|\\[\s\S])*\s*\)|\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\[\s\S])*"?|'(?:[^'\\\n]|\\[\s\S])*'?/gi

/** STORY 7.1 — a stylesheet with its comments removed and its strings kept, by the scan the validator trusts. A comment
 *  between two name or number characters becomes one space, so `1px/**\/2px` stays two tokens; anywhere else it goes. */
export function stripCssComments(css: string): string {
  return css.replace(COMMENT_OR_STRING, (m, at: number, all: string) => {
    if (!m.startsWith('/*')) return m
    return /[\w-]/.test(all.charAt(at - 1)) && /[\w-]/.test(all.charAt(at + m.length)) ? ' ' : ''
  })
}

/** STORY 7.1 — Round 3's D13 lint: a C0 control character other than line feed and carriage return — a tab included, since the theme carries none (Question 2) — by line. The
 *  compiler's expression tokens and user-text markers are built from C0 characters (`core.ts`'s `T0`…`U1`), so a design
 *  file carrying one could forge either. */
function controlCharacters(file: string, text: string): Failure[] {
  const out: Failure[] = []
  text.split('\n').forEach((line, i) => {
    // a tab too (Question 2, owner, 2026-10-06): the theme carries none (the formatting contract, rule 1) and nothing converts
    const c = /[\u0000-\u0009\u000b\u000c\u000e-\u001f]/.exec(line)?.[0]
    if (c !== undefined) push(out, 'control-character', `${file} line ${i + 1} carries the control character U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')} — a design file holds no C0 control character but line feed and carriage return: the compiler's own tokens are made of them (D13), and the theme is written with no tab (two spaces a level).`)
  })
  return out
}

function untokened(css: string): string | null {
  const bare = css.replace(COMMENT_OR_STRING, (m) => (m.startsWith('/*') ? ' ' : '""'))
  const mode = /prefers-color-scheme|\bdata-mode(?![\w-])|\bscheme-(?:light|dark)(?![\w-])|\blight-dark(?=\()|(?<![\w-])color-scheme(?![\w-])/i.exec(bare)
  if (mode !== null) return `names the mode \`${mode[0]}\``
  // every declaration: a run the next `;` or `}` ends (one a `{` ends is a selector or an at-rule's prelude), so a rule
  // nested inside another hides nothing in the declarations around it
  for (const [, declaration = '', end] of bare.matchAll(/([^{};]*)([{};]|$)/g)) {
    const at = declaration.indexOf(':')
    const literal = end === '{' || at === -1 ? null : /#[0-9a-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.exec(declaration.slice(at + 1).replace(/url\([^)]*\)/gi, 'url()'))
    if (literal !== null) return `writes the colour literal \`${literal[0]}\` (in \`${declaration.trim()}\`)`
  }
  return null
}

/** DW-196 (Story 6.1): `darkCapabilities` is DERIVED from the design, and the declaration must say exactly that — in both
 *  directions, in `DARK_CAPABILITIES`' words. `tokens` is earned by a stylesheet `untokened` finds nothing in, and is
 *  required of every design (AD-30's "a design stylesheet that names `prefers-color-scheme`, a scheme class or
 *  `data-mode` fails the build" gets its reader here); handed no stylesheet, only its presence is required. `background`
 *  is earned by offering two or more values of a universal that takes a dark override — the Background role (FR-D7);
 *  `override` by one of the design's own controls declaring `darkOverride` (FR-F7). One code, naming every word missing,
 *  unearned or unknown. */
function darkCapabilityFailures(design: DesignJson, controlValues: Readonly<Record<string, readonly string[]>>, css?: string): Failure[] {
  const declared: unknown[] = Array.isArray(design.darkCapabilities) ? design.darkCapabilities : []
  const words: readonly unknown[] = DARK_CAPABILITIES
  const why: Record<string, string> = {
    tokens: 'its stylesheet reads the pack\'s tokens alone, so the pack\'s dark palette is its dark look — required of every design',
    background: 'it offers two or more Background values, so its ground can differ in dark (FR-D7)',
    override: 'one of its own controls declares darkOverride (FR-F7)',
  }
  const stray = css === undefined ? null : untokened(css)
  const earned = new Set<string>()
  if (stray === null) earned.add('tokens')
  if (UNIVERSALS.some((u) => u.darkOverride === true && (controlValues[u.name] ?? []).filter((v) => u.values.includes(v)).length >= 2)) earned.add('background')
  if ((Array.isArray(design.controlSchema) ? design.controlSchema : []).some((c) => c.darkOverride === true)) earned.add('override')
  const said: string[] = []
  for (const w of earned) if (!declared.includes(w)) said.push(`missing ${w} — ${why[w]}`)
  // tokens is REQUIRED, so leaving the word out is no way past the reader: the stray literal or mode is named either way
  if (stray !== null && !declared.includes('tokens')) said.push(`missing tokens, which this design cannot earn — style.css ${stray}, and a design's colours come from the pack's tokens alone (AD-30)`)
  for (const w of new Set(declared)) {
    if (!words.includes(w)) said.push(`unknown ${JSON.stringify(w)} — the words are ${DARK_CAPABILITIES.join(' · ')}`)
    else if (!earned.has(w as string)) said.push(w === 'tokens' ? `unearned tokens — style.css ${stray}, and a design's colours come from the pack's tokens alone (AD-30)` : `unearned ${String(w)} — the design does not do it: ${why[w as string]}`)
  }
  if (declared.length !== new Set(declared).size) said.push('a word is listed twice — it is a set')
  if (said.length === 0) return []
  const out: Failure[] = []
  push(out, 'dark-capabilities', `darkCapabilities says ${JSON.stringify(declared)}, and what the design does in dark is ${JSON.stringify(DARK_CAPABILITIES.filter((w) => earned.has(w)))}: ${said.join('; ')}.`)
  return out
}
