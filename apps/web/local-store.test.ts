import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localUses, usesIn } from './lib/local-store.ts'

/* STORY 8.4 — THE DELETE WINDOW'S LOCAL HALF: which of this browser's own copies name an image, and their sections. The read itself is
   IndexedDB's, which no runner here has; the keyboard gate's delete journeys walk it in a real browser (`tools/keyboard/assets.spec.mjs`). */

const PIC = '6f1c2b0a-0000-4000-8000-00000000a729'
const instance = (layerName: string, content: unknown, hidden = false) => ({ instanceId: layerName, layerName, designId: 'controls/1', content, controls: {}, data: {}, darkOverrides: {}, hidden, memberVisibility: 'everyone', isMainFeed: false, parkedControls: {} })
const record = (projectId: string, home: ReturnType<typeof instance>[]) => ({ projectId, docs: { home: { schemaVersion: 1, instances: home } } }) as never

test('a copy that names the image is named with its sections; one that does not is not; one that names it in a hidden section is', () => {
  const records = [
    record('p-names', [instance('Hero', { picture: PIC }), instance('Grid', {})]),
    record('p-not', [instance('Hero', { picture: '6f1c2b0a-0000-4000-8000-000000000000' })]),
    record('p-hidden', [instance('Logo wall', { logos: [{ src: PIC }] }, true)]),
  ]
  assert.deepEqual(usesIn(records, PIC), [{ projectId: 'p-names', sections: ['Hero'] }, { projectId: 'p-hidden', sections: ['Logo wall'] }])
  assert.deepEqual(usesIn([], PIC), [])
})

test('no IndexedDB at all: nothing local, and no throw — the editor then sends every change at once (FR-D10)', async () => {
  // the control: this runner really has none
  assert.equal(typeof (globalThis as { indexedDB?: unknown }).indexedDB, 'undefined')
  assert.deepEqual(await localUses('00000000-0000-4000-8000-0000000000aa', PIC), [])
})
