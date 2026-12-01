import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { greyedProps, marked, reason } from './components/kit/greyed.ts'

// UX-DR3 by construction, and the construction under test: the one place every control
// gets its greyed attributes, its reason sentence and its R-69 marking.

test('greyedProps: nothing without greyed, the announced form with it', () => {
  assert.deepEqual(greyedProps('x'), {})
  assert.deepEqual(greyedProps('x', { reason: 'Off while the header sits over the hero image.' }), {
    'aria-disabled': true,
    'aria-describedby': 'x-reason',
    'data-greyed': '',
    tabIndex: 0, // stays in the Tab order — P0-0: read aloud with its reason
  })
})

test('a greyed control must say why — a blank reason throws', () => {
  assert.throws(() => greyedProps('x', { reason: '  ' }), /must say why/)
  assert.throws(() => reason('x', { reason: '' }), /must say why/)
})

test('reason: the sentence under the control, addressed by aria-describedby', () => {
  assert.equal(reason('x'), null)
  const html = renderToStaticMarkup(reason('x', { reason: 'Fixed at 3 while the lead item is full width.' }))
  assert.match(html, /^<p id="x-reason" class="[^"]*text-ink-soft[^"]*">Fixed at 3 while the lead item is full width\.<\/p>$/)
})

test('marked (R-69): the value in force, unless it is not this control’s own', () => {
  assert.equal(marked('Newest'), 'Newest')
  assert.equal(marked('Newest', { reason: 'Nothing to scroll.' }), 'Newest')
  assert.equal(marked('Newest', { reason: 'The list you picked is the order.', value: null }), null)
})

// Story 7.28 — the Kit switch's two props, read out of the file (`node --test` cannot load `.tsx`, `kit-button.test.ts`)
const TOGGLE = readFileSync('components/kit/toggle.tsx', 'utf8')

test('Toggle busy (R-98): aria-busy and aria-disabled while its save is in flight — never `disabled` — and a press is swallowed', () => {
  assert.match(TOGGLE, /aria-busy=\{busy \|\| undefined\}\n\s*aria-disabled=\{busy \|\| undefined\}/)
  assert.match(TOGGLE, /onClick=\{onToggle && !greyed && !busy \? \(\) => onToggle\(!checked\) : undefined\}/)
  assert.doesNotMatch(TOGGLE, /\sdisabled[=}]/, 'never the native disabled: the switch keeps its tab stop')
  // greyed wins aria-disabled with its reason, so the spread comes after busy's own
  assert.ok(TOGGLE.indexOf('aria-disabled={busy || undefined}') < TOGGLE.indexOf('{...greyedAria}'))
})

test('Toggle helper (D6a :125-130): two columns — the label 12.5/500 over the helper 11px soft, both ink-faint when greyed — the switch top-aligned 2px down and described by the helper; no helper, the row callers always had', () => {
  assert.match(TOGGLE, /<div className="flex items-start gap-\[11px\]">/)
  assert.match(TOGGLE, /className=\{`text-\[12\.5px\] font-medium \$\{greyed \? 'text-ink-faint' : 'text-ink'\}`\}/)
  assert.match(TOGGLE, /className=\{`text-\[11px\] leading-\[1\.5\] text-pretty \$\{greyed \? 'text-ink-faint' : 'text-ink-soft-aa'\}`\}/)
  assert.match(TOGGLE, /\$\{helper === undefined \? '' : 'mt-\[2px\] shrink-0'\}/)
  assert.match(TOGGLE, /helper === undefined \? null : `\$\{id\}-helper`/)
  // the control: a caller with no helper keeps the one-line row and its describedby is the reason's alone (or none)
  assert.match(TOGGLE, /helper === undefined \? \(\n\s*<div className="flex items-center justify-between coarse:in-\[\[data-editor\]\]:min-h-11">/)
  assert.match(TOGGLE, /aria-describedby=\{described \|\| undefined\}/)
})
