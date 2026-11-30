import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CardDesigns } from '@inflozo/library'
import type { ProjectDoc } from '@inflozo/section-runtime'
import type { PackRecord, PackRecords } from './lib/pack-edit.ts'
import {
  append, autoFrom, backoffSeconds, BACKOFF_S, canRedo, canUndo, DEPTH, EMPTY_JOURNAL, flushDecision, flushed,
  CARDS_KEY, flushPayload, hydratedCards, hydratedDoc, hydratedPacks, hydratedPreset, hydrationFor, journalCleared, ownFlushLanded, labelOf, maxSeq, owedOf, PACK_KEY, PACK_RECORDS_KEY, panelOpen, redo, undo, unsynced,
  restingState, isSentMessage, sendBody, sentBy, sentMessage, signOutFlow, unsyncedEdits, vanishedDesign, withoutDoc, type Journal, type OwedRecord, type SyncState,
  REFUSED_COPY, refusalOf,
  isMovedMessage, MOVED_CHANNEL, movedMessage, SENT_CHANNEL, takeMoves, type Move,
} from './lib/journal.ts'
import { readFileSync } from 'node:fs'

/* STORY 5.8 — the journal, the indicator and the backoff, asserted where `node --test` can reach them. Every row of
   the spec's matrix that is a RULE rather than a gesture is here; the gestures themselves are
   `tools/probe/run-verify-editor.cjs`'s steps 61 onward, on the deployed editor.

   R-141's THREE SHORTCUTS LEFT THIS FILE AT STORY 5.9, with `shortcutFor` and `holdsCaret` themselves: the map is
   not the journal's business, and the whole of it — Story 5.8's assertions included — is now `keymap.test.ts`.

   Nothing below counts anything it could derive: the depth test reads `DEPTH`, the backoff test reads `BACKOFF_S`,
   and the label test walks every state of the union rather than listing five strings (standing rule 4). */

const doc = (...ids: string[]): ProjectDoc => ({
  schemaVersion: 1,
  instances: ids.map((id) => ({
    instanceId: id, layerName: id, designId: `a1/${id}`, content: {}, controls: {}, data: {},
    darkOverrides: {}, hidden: false, isMainFeed: false, memberVisibility: 'everyone',
  })),
}) as ProjectDoc

/** One edit, as `commit()` makes one: the doc either side of it. */
const edit = (j: Journal, docKey: string, before: ProjectDoc, after: ProjectDoc) =>
  append(j, { txn: `t${j.nextSeq}`, docKey, before, after })

const ids = (d: ProjectDoc) => d.instances.map((i) => i.instanceId)

// ── the journal ────────────────────────────────────────────────────────────────────────────────────────────────

test('one gesture is one transaction is one undo step (AD-16), and undo restores the whole touched doc', () => {
  const first = edit(EMPTY_JOURNAL, 'home', doc('a'), doc('a', 'b'))
  const second = edit(first.journal, 'home', doc('a', 'b'), doc('a', 'b', 'c'))
  assert.equal(second.journal.entries.length, 2, 'two gestures, two entries — never one per operation')

  const back = undo(second.journal)
  assert.deepEqual(ids(back!.docs.home!), ['a', 'b'], 'the head entry restores its `before`')
  const again = undo(back!.journal)
  assert.deepEqual(ids(again!.docs.home!), ['a'], 'and the one below it restores its own')
  assert.equal(undo(again!.journal), null, 'an empty journal undoes nothing')
})

test('redo puts back exactly what undo took, and only what was undone', () => {
  const first = edit(EMPTY_JOURNAL, 'home', doc('a'), doc('a', 'b'))
  const back = undo(first.journal)!
  assert.ok(canRedo(back.journal) && !canUndo(back.journal))
  const forward = redo(back.journal)!
  assert.deepEqual(ids(forward.docs.home!), ['a', 'b'])
  assert.equal(redo(forward.journal), null, 'nothing left to redo')
})

test('an edit while undone > 0 DISCARDS the undone tail — the ordinary editor rule', () => {
  const one = edit(EMPTY_JOURNAL, 'home', doc(), doc('a'))
  const two = edit(one.journal, 'home', doc('a'), doc('a', 'b'))
  const back = undo(undo(two.journal)!.journal)!
  assert.equal(back.journal.undone, 2)

  const fresh = edit(back.journal, 'home', doc(), doc('z'))
  assert.equal(fresh.journal.undone, 0)
  assert.equal(fresh.journal.entries.length, 1, 'the two undone entries are gone, not kept beside the new one')
  assert.equal(canRedo(fresh.journal), false, 'and nothing can redo into a history the new edit replaced')
  assert.deepEqual([...fresh.dropped].sort(), [1, 2], 'both dropped seqs are named, so the device drops them too')
})

test(`the journal holds exactly ${DEPTH} edits: the ${DEPTH + 1}st drops the oldest and undo still reaches back ${DEPTH}`, () => {
  let j = EMPTY_JOURNAL
  for (let n = 0; n <= DEPTH; n += 1) j = edit(j, 'home', doc(`i${n}`), doc(`i${n + 1}`)).journal
  assert.equal(j.entries.length, DEPTH, 'trimmed from the head')
  assert.equal(j.entries[0]?.seq, 2, 'the oldest entry is the one that went')

  // undo every one of them, and the next press answers nothing rather than reaching further back
  let steps = 0
  let cursor: Journal = j
  for (;;) {
    const back = undo(cursor)
    if (!back) break
    cursor = back.journal
    steps += 1
  }
  assert.equal(steps, DEPTH, `undo reaches back exactly ${DEPTH} edits and no further`)
})

test('the trim names the seq it dropped, so the device never keeps an entry the journal does not', () => {
  let j = EMPTY_JOURNAL
  for (let n = 0; n < DEPTH; n += 1) j = edit(j, 'home', doc(), doc(`i${n}`)).journal
  const over = edit(j, 'home', doc(), doc('over'))
  assert.deepEqual(over.dropped, [1])
})

test('AD-16: the count is EDITS above the watermark, and it is distinct transaction ids', () => {
  const one = edit(EMPTY_JOURNAL, 'home', doc(), doc('a'))
  const two = edit(one.journal, 'post', doc(), doc('b'))
  assert.equal(unsyncedEdits(two.journal), 2)
  const after = flushed(two.journal, two.journal.stamp, maxSeq(two.journal))
  assert.equal(unsyncedEdits(after), 0, 'the watermark moved past both')
  const three = edit(after, 'home', doc('a'), doc('a', 'c'))
  assert.equal(unsyncedEdits(three.journal), 1)
})

// ── what a flush sends, and the race it must survive ───────────────────────────────────────────────────────────

test('the timer with nothing unsynced sends NOTHING — the matrix\'s own row', () => {
  assert.equal(unsynced(EMPTY_JOURNAL), false)
  assert.deepEqual(flushPayload(EMPTY_JOURNAL, { home: doc('a') }), { docs: {} })
  const one = edit(EMPTY_JOURNAL, 'home', doc(), doc('a'))
  assert.equal(unsynced(one.journal), true)
})

test('a flush sends only the docs the journal names, each as it stands NOW', () => {
  const one = edit(EMPTY_JOURNAL, 'home', doc(), doc('a'))
  const two = edit(one.journal, 'site', doc(), doc('s'))
  const docs = { home: doc('a'), site: doc('s'), post: doc('untouched') }
  assert.deepEqual(Object.keys(flushPayload(two.journal, docs).docs).sort(), ['home', 'site'])
})

test('AN UNDO IS SENT TOO — it changes the document without appending an edit', () => {
  const one = edit(EMPTY_JOURNAL, 'home', doc(), doc('a'))
  const synced = flushed(one.journal, one.journal.stamp, maxSeq(one.journal))
  assert.equal(unsynced(synced), false)
  const back = undo(synced)!
  assert.equal(unsynced(back.journal), true, 'an undone edit the server still holds is work owed')
  assert.deepEqual(Object.keys(flushPayload(back.journal, { home: doc() }).docs), ['home'])
})

test('AN EDIT MADE WHILE A FLUSH IS IN FLIGHT IS KEPT — the stamp is what makes that true', () => {
  const one = edit(EMPTY_JOURNAL, 'home', doc(), doc('a'))
  // the request leaves here, carrying `home`
  const sentStamp = one.journal.stamp
  const upTo = maxSeq(one.journal)
  // …and the customer types again before it lands
  const during = edit(one.journal, 'home', doc('a'), doc('a', 'b'))
  const after = flushed(during.journal, sentStamp, upTo)
  assert.equal(unsynced(after), true, 'the newer edit is still owed')
  assert.deepEqual(Object.keys(flushPayload(after, { home: doc('a', 'b') }).docs), ['home'])
  // the control: with no edit during the flight, the success clears it
  assert.equal(unsynced(flushed(one.journal, sentStamp, upTo)), false)
})

// ── FR-D9's refusal ────────────────────────────────────────────────────────────────────────────────────────────

test('FR-D9: a restored doc naming a design the library no longer holds is refused WHOLE, never half-applied', () => {
  const held = (id: string) => id !== 'a1/gone'
  assert.equal(vanishedDesign(doc('a', 'b'), held), null)
  const broken = doc('a', 'gone', 'c')
  assert.equal(vanishedDesign(broken, held), 'a1/gone', 'the check names the design and answers before anything is applied')
})

// ── B6's indicator ─────────────────────────────────────────────────────────────────────────────────────────────

test('B6: every state has its own name, the panel opens on Retrying, on R-213\'s Signed out and on R-275\'s Can\'t sync, and on nothing else', () => {
  const states: SyncState[] = [
    { kind: 'rest', owed: true },
    { kind: 'rest', owed: false },
    { kind: 'syncing' },
    { kind: 'retrying', attempt: 1, seconds: 5 },
    { kind: 'signed-out' },
    { kind: 'refused', why: 'gone' },
    { kind: 'fallback' },
  ]
  const labels = states.map(labelOf)
  assert.equal(new Set(labels).size, states.length, 'no two states answer to the same name')
  assert.deepEqual(states.filter(panelOpen).map((s) => s.kind), ['retrying', 'signed-out', 'refused'])
  assert.equal(labelOf({ kind: 'signed-out' }), 'Signed out')
  // R-275: one name for both causes — the panel's sentence tells them apart, never the label
  assert.equal(labelOf({ kind: 'refused', why: 'gone' }), "Can't sync")
  assert.equal(labelOf({ kind: 'refused', why: 'change' }), REFUSED_COPY.title)
  // the resting names are B6's own, not S4a's "Saved" — the divergence the Code Map records
  assert.equal(labelOf({ kind: 'rest', owed: true }), 'Saved on this device')
  assert.equal(labelOf({ kind: 'fallback' }), 'Syncing every change to the cloud')
})

test('R-275 (DW-304): the route\'s own status decides — 404 is gone, 400 and 422 a change; 401, 409, 423, a 5xx and no answer are no refusal for good', () => {
  assert.equal(refusalOf(404), 'gone', 'the RPC\'s one answer to "no such project" and "not yours"')
  assert.equal(refusalOf(400), 'change')
  assert.equal(refusalOf(422), 'change')
  // the controls, each with a flow of its own: Signed out (R-213), the conflict dialog, the displaced session, Retrying
  for (const status of [200, 401, 409, 423, 500, 502, 503, 504, null]) assert.equal(refusalOf(status), null, String(status))
})

test('R-275: Can\'t sync\'s words are the ruled ones, one list (R-170) — R-190\'s "unsynced" word, and no "connection returns"', () => {
  assert.deepEqual(REFUSED_COPY, {
    title: "Can't sync",
    gone: "Your changes can't reach this project: it was deleted, or this browser is now signed in to another account.",
    change: "Inflozo couldn't accept your latest change. Undo it, and your work will sync again.",
    projects: 'Go to Projects',
  })
  for (const words of Object.values(REFUSED_COPY)) {
    assert.doesNotMatch(words, /connection returns|unsaved/i, words)
    assert.doesNotMatch(words, /device/i, 'neither names the device, so fallback says them too')
  }
  // the panel, the indicator and Run checks read this list, never a literal of their own
  const panel = readFileSync('components/editor/save-state.tsx', 'utf8')
  assert.match(panel, /REFUSED_COPY\[state\.why\]/)
  assert.match(panel, /id="editor-go-projects"[\s\S]*?\{REFUSED_COPY\.projects\}/)
  assert.match(panel, /state\.kind === 'refused' && state\.why === 'change' \? null/, '*change* carries no control')
})

test('R-275: Can\'t sync\'s glyph is Tabler\'s `x`, path for path, in the Kit\'s red circle', () => {
  const tabler = JSON.parse(readFileSync('../../packages/library/icons/tabler.json', 'utf8'))
  const want = (tabler.icons.x.outline as [string, { d: string }][]).map(([, a]) => a.d)
  const icons = readFileSync('components/kit/icons.tsx', 'utf8')
  const at = icons.indexOf('export const SyncRefused')
  assert.ok(at > -1)
  const glyph = icons.slice(at, icons.indexOf(')\n', at))
  assert.deepEqual([...glyph.matchAll(/<path d="([^"]+)" \/>/g)].map((m) => m[1]), want)
  assert.match(readFileSync('components/kit/persistence-indicator.tsx', 'utf8'), /"Can't sync": \{ fill: 'bg-danger-text', Glyph: SyncRefused \}/)
})

test('R-144: the resting state reports what is OWED — green with nothing to send, grey the moment there is', () => {
  // it is DERIVED from the journal, never remembered: this is what let the four-second fade go
  assert.deepEqual(restingState(EMPTY_JOURNAL), { kind: 'rest', owed: false })
  assert.equal(labelOf(restingState(EMPTY_JOURNAL)), 'Synced', 'nothing owed reads as on the server')

  const edited = append(EMPTY_JOURNAL, { txn: 't', docKey: 'home', before: doc(), after: doc('a') }).journal
  assert.deepEqual(restingState(edited), { kind: 'rest', owed: true })
  assert.equal(labelOf(restingState(edited)), 'Saved on this device', 'an edit is owed until it goes up')

  // …and a flush that lands puts it back, with no timer in between
  const sent = flushed(edited, edited.stamp, maxSeq(edited))
  assert.equal(labelOf(restingState(sent)), 'Synced')

  // an UNDO is owed too, so the circle goes grey again rather than claiming the server has it
  assert.equal(labelOf(restingState(undo(sent)!.journal)), 'Saved on this device')
})

test('the backoff is 5 · 10 · 20 · 40 · 60, capped, and never goes backwards', () => {
  const seen = BACKOFF_S.map((_, n) => backoffSeconds(n + 1))
  assert.deepEqual(seen, [...BACKOFF_S])
  assert.equal(backoffSeconds(BACKOFF_S.length + 9), BACKOFF_S[BACKOFF_S.length - 1], 'capped, however many attempts')
  assert.equal(backoffSeconds(0), BACKOFF_S[0], 'and an attempt below the first is the first')
})

// ── AD-15's hydrate comparison ─────────────────────────────────────────────────────────────────────────────────

test('AD-15 / §AD1.1: the comparison is `revision` vs `base_revision` and NOTHING else', () => {
  assert.deepEqual(hydrationFor(null, 7), { kind: 'first' }, 'no local record: the server\'s doc, an empty journal')
  assert.deepEqual(hydrationFor({ baseRevision: 7 }, 7), { kind: 'local' }, 'equal: the doc AND the journal survive')
  assert.deepEqual(hydrationFor({ baseRevision: 6 }, 7), { kind: 'cloud' }, 'differing: the cloud doc wins, journal cleared')
  assert.deepEqual(hydrationFor({ baseRevision: 8 }, 7), { kind: 'cloud' }, 'and it is inequality, not "behind"')
  assert.deepEqual(hydrationFor({ baseRevision: 0 }, 0), { kind: 'local' }, 'a never-synced project is revision 0 on both sides')
})

test('the auto-generated set survives a reload, narrowed to the canvases still offered', () => {
  assert.deepEqual(autoFrom(['home', 'post', 'private'], ['home', 'post', 'tag']), ['home', 'post'])
  assert.deepEqual(autoFrom([], ['home']), [])
})

// ── who may flush, and when nothing goes out at all ────────────────────────────────────────────────────────────

test('AD-15: autosave off stops THE TIMER ALONE — ⌘S and the tab closing still send', () => {
  const owed = append(EMPTY_JOURNAL, { txn: 't', docKey: 'home', before: doc(), after: doc('a') }).journal
  assert.equal(flushDecision(owed, 'timer', true), 'send')
  assert.equal(flushDecision(owed, 'timer', false), 'nothing', 'the timer, and only the timer, is what stops')
  assert.equal(flushDecision(owed, 'manual', false), 'send', '⌘S still sends')
  assert.equal(flushDecision(owed, 'unload', false), 'send', 'and so does the tab going')
  assert.equal(flushDecision(owed, 'change', false), 'send', 'as does fallback mode, which has nowhere local to put it')
})

test('nothing owed means NO REQUEST AT ALL — except ⌘S, which is always acknowledged', () => {
  for (const why of ['timer', 'change', 'retry', 'unload'] as const) {
    assert.equal(flushDecision(EMPTY_JOURNAL, why, true), 'nothing', why)
  }
  assert.equal(flushDecision(EMPTY_JOURNAL, 'manual', true), 'acknowledge', 'a press that does nothing visible reads as broken')
  assert.equal(flushDecision(EMPTY_JOURNAL, 'manual', false), 'acknowledge', 'and autosave has nothing to do with it')
})

// ── the two matrix rows about WHICH doc comes back ─────────────────────────────────────────────────────────────

test('undo across canvases restores the doc the TRANSACTION touched, not the one being looked at', () => {
  // the last edit was on `post`; the customer has since moved to `home`
  const onPost = append(EMPTY_JOURNAL, { txn: 'p1', docKey: 'post', before: doc('x'), after: doc('x', 'y') })
  const back = undo(onPost.journal)!
  assert.deepEqual(Object.keys(back.docs), ['post'], 'the entry names its own doc, so the canvas shown never enters into it')
  assert.deepEqual(ids(back.docs.post!), ['x'])
  assert.deepEqual(Object.keys(back.journal.pending), ['post'], 'and it is `post` that is owed to the server')
})

test("AD-22's round trip: undoing the last section off hands back the doc that was there, whole", () => {
  // the forward edit empties a synthesizable canvas; `committed()` (round-trip.ts) then gives it its default stack
  // back. What the JOURNAL owes is the doc as it stood BEFORE — one assignment, and the round trip is re-decided
  // from it exactly as a forward edit decides it.
  const emptied = append(EMPTY_JOURNAL, { txn: 'e1', docKey: 'tag', before: doc('only'), after: doc() })
  const back = undo(emptied.journal)!
  assert.deepEqual(ids(back.docs.tag!), ['only'], 'the section returns')
  const forward = redo(back.journal)!
  assert.deepEqual(ids(forward.docs.tag!), [], 'and redo empties it again')
})

test('a tab-close flush of our own is recognised on the way back in, and another session\'s write never is', () => {
  const a = { instances: [{ x: 1, y: undefined }] }
  const local = { baseRevision: 4, docs: { home: a, post: { instances: [] } }, journal: { ...EMPTY_JOURNAL, pending: { home: 1 } } }
  const sameReordered = { home: JSON.parse('{"instances":[{"x":1}]}') }
  assert.equal(ownFlushLanded(local, 5, sameReordered), true, 'base + 1 and the owed doc is ours')
  assert.equal(ownFlushLanded(local, 6, sameReordered), false, 'two revisions on: somebody else wrote as well')
  assert.equal(ownFlushLanded(local, 5, { home: { instances: [] } }), false, 'the control: a different doc is another session')
  assert.equal(ownFlushLanded(local, 5, {}), false)
  assert.equal(ownFlushLanded({ ...local, journal: EMPTY_JOURNAL }, 5, sameReordered), false, 'nothing was owed, so it was not us')
})

/* ── STORY 5.17: the two halves this story adds, where the journal's own proofs live ────────────────────────────
   `'release'` is Hand over's flush, and `journalCleared` is the generation half of AD-15's clearing rule — beside
   `hydrationFor` and deliberately not inside it. */

test('AD-15\'s flush contract: `release` sends whatever is owed, autosave off included', () => {
  const owing = edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal
  // UNSYNCED WORK NEVER CROSSES A LOCK BOUNDARY, so Hand over flushes BEFORE it releases — and like `manual` and
  // `unload` it falls through the autosave test, because AD-15 stops the TIMER alone.
  assert.equal(flushDecision(owing, 'release', false), 'send')
  assert.equal(flushDecision(owing, 'release', true), 'send')
  assert.equal(flushDecision(owing, 'timer', false), 'nothing', 'the half this story must not have widened')
  // nothing owed is nothing to send: a release is not a keystroke, so it is not acknowledged either
  assert.equal(flushDecision(EMPTY_JOURNAL, 'release', true), 'nothing')
  assert.equal(flushDecision(EMPTY_JOURNAL, 'manual', true), 'acknowledge')
})

test('AD-15: the journal goes for EITHER reason, and the generation decides on its own', () => {
  const same = hydrationFor({ baseRevision: 9 }, 9)
  const moved = hydrationFor({ baseRevision: 9 }, 10)
  const fresh = hydrationFor(null, 0)
  // the revision half, unchanged by Story 5.17
  assert.equal(journalCleared(same, false), false)
  assert.equal(journalCleared(moved, false), true)
  assert.equal(journalCleared(fresh, false), true)
  // THE GENERATION HALF DECIDES ON ITS OWN, with no revision comparison involved — which is the whole reason it is
  // beside `hydrationFor` and not inside it: a take-over whose new holder has written nothing leaves the revisions
  // EQUAL, so a folded rule would never clear the displaced session's journal.
  assert.equal(journalCleared(same, true), true)
  assert.equal(journalCleared(moved, true), true)
  // and `hydrationFor` itself is untouched: it still answers the revision question and only that
  assert.deepEqual(same, { kind: 'local' })
})

/* ── R-214 (Story 5.24e): signing out sends, then erases, and asks first when it cannot send ─────────────────────── */

test('R-214: what a local record owes is the flush\'s own payload and AD-16\'s count — and a record owing nothing owes nothing', () => {
  const owing = edit(edit(EMPTY_JOURNAL, 'home', doc('a'), doc('a', 'b')).journal, 'post', doc(), doc('c')).journal
  const docs = { home: doc('a', 'b'), post: doc('c'), page: doc('d') }
  // …with what its 200 marks sent: the journal's own stamp and highest sequence, as the flush's `flushed` is handed them
  assert.deepEqual(owedOf('p1', { baseRevision: 4, docs, journal: owing }), { projectId: 'p1', base: 4, docs: { home: docs.home, post: docs.post }, edits: 2, stamp: owing.stamp, upTo: maxSeq(owing) })
  assert.equal(owedOf('p1', { baseRevision: 4, docs, journal: flushed(owing, owing.stamp, maxSeq(owing)) }), null, 'everything sent')
  assert.equal(owedOf('p1', { baseRevision: 4, docs, journal: EMPTY_JOURNAL }), null, 'never edited')
})

test('R-214: nothing owed → erase → sign out; all sent → erase → sign out; a failure asks first, and only Sign out anyway erases', async () => {
  const record = (projectId: string, edits: number): OwedRecord => ({ projectId, base: 3, docs: { home: doc('a') }, edits, stamp: 2, upTo: 2 })
  /** the flow with fakes, every call written down in the order it was made */
  const run = async (owed: OwedRecord[], sends: (r: OwedRecord) => boolean, answer?: boolean, eraseFails = false) => {
    const calls: string[] = []
    const went = await signOutFlow({
      owed: async () => {
        calls.push('owed')
        return owed
      },
      send: async (r) => {
        calls.push(`send ${r.projectId}`)
        return sends(r)
      },
      erase: async () => {
        calls.push('erase')
        if (eraseFails) throw new Error('blocked')
      },
      signOut: async () => {
        calls.push('sign out')
      },
      ask: async (edits) => {
        calls.push(`ask ${edits}`)
        if (answer === undefined) throw new Error('asked when everything was sent')
        return answer
      },
    })
    return { went, calls }
  }
  assert.deepEqual(await run([], () => true), { went: true, calls: ['owed', 'erase', 'sign out'] }, 'nothing owed')
  assert.deepEqual(await run([record('p1', 2), record('p2', 1)], () => true), { went: true, calls: ['owed', 'send p1', 'send p2', 'erase', 'sign out'] }, 'all sent')
  // the ask counts the edits that would be LOST — the unsent records' alone
  assert.deepEqual(await run([record('p1', 2), record('p2', 1)], (r) => r.projectId === 'p1', false), { went: false, calls: ['owed', 'send p1', 'send p2', 'ask 1'] }, 'Wait: no erase, no sign-out')
  assert.deepEqual(await run([record('p1', 2), record('p2', 1)], () => false, true), { went: true, calls: ['owed', 'send p1', 'send p2', 'ask 3', 'erase', 'sign out'] }, 'Sign out anyway')
  assert.deepEqual(await run([], () => true, undefined, true), { went: true, calls: ['owed', 'erase', 'sign out'] }, 'an erase that fails still signs out')
})

test('R-214: the sign-out sends the flush\'s own body WITHOUT a lock session, and only a 200 is sent', () => {
  const owing = edit(EMPTY_JOURNAL, 'home', doc('a'), doc('a', 'b')).journal
  const record = owedOf('p1', { baseRevision: 4, docs: { home: doc('a', 'b') }, journal: owing }) as OwedRecord
  // routine call 3: no `session` — the revision compare-and-set guards it, so the route's absent branch refuses nothing
  assert.deepEqual(JSON.parse(sendBody(record)), { base: 4, docs: { home: doc('a', 'b') } })
  assert.equal(sentBy(200), true)
  // another writer, no session, the server failing, and no answer at all: each "cannot send" — the ask's business
  for (const status of [409, 401, 500, 502, 503, null]) assert.equal(sentBy(status), false, String(status))
})

test('R-214: a 200 the sign-out got is told to the open editor as its own flush\'s answer — and only a well-formed one is read', () => {
  const owing = edit(edit(EMPTY_JOURNAL, 'home', doc('a'), doc('a', 'b')).journal, 'post', doc(), doc('c')).journal
  const record = owedOf('p1', { baseRevision: 4, docs: { home: doc('a', 'b'), post: doc('c') }, journal: owing }) as OwedRecord
  const told = sentMessage(record, { revision: 5 })
  assert.deepEqual(told, { type: 'sent', project: 'p1', base: 4, revision: 5, stamp: owing.stamp, upTo: maxSeq(owing) })
  // what the editor then does with it is its own 200's step, and it leaves nothing owed of what was sent
  assert.equal(unsynced(flushed(owing, told.stamp, told.upTo)), false)
  assert.equal(isSentMessage(told), true)
  for (const junk of [null, 'sent', { ...told, type: 'released' }, { ...told, project: 7 }, { ...told, base: '4' }, { ...told, upTo: 1.5 }]) {
    assert.equal(isSentMessage(junk), false, JSON.stringify(junk))
  }
})

/* ── STORY 6.3: a Style Pack change is an edit, and a transaction may hold the pack beside a doc ─────────────────────
   FR-D9 lists "Style Pack changes" in the undo history, §AD1 counts one as an edit, and R-161's grouped undo arrives with
   Site Remix's Both: the canvas's doc and the pack in ONE transaction, undone whole. */

/** A pack change, as `commitPack` journals it: the preset ids either side, under its own key. */
const packEdit = (j: Journal, before: string, after: string, txn = `t${j.nextSeq}`) => append(j, { txn, docKey: PACK_KEY, before, after })

test('6.3: a pack change undoes to the preset before and redoes to the one after — one entry, one edit', () => {
  const switched = packEdit(EMPTY_JOURNAL, 'paper', 'tangerine').journal
  assert.equal(unsyncedEdits(switched), 1)
  const back = undo(switched)!
  assert.deepEqual(back, { journal: back.journal, docs: {}, preset: 'paper' }, 'the preset comes back, and no doc does')
  assert.deepEqual(Object.keys(back.journal.pending), [PACK_KEY], 'the pack is owed to the server again')
  const forward = redo(back.journal)!
  assert.equal(forward.preset, 'tangerine')
  assert.deepEqual(forward.docs, {})
})

test('6.3: a two-entry transaction — Remix\'s Both — counts one edit, undoes whole and redoes whole', () => {
  const before = edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal
  const designs = append(before, { txn: 'both', docKey: 'home', before: doc('a'), after: doc('b') }).journal
  const both = packEdit(designs, 'paper', 'neon', 'both').journal
  assert.equal(unsyncedEdits(both), 2, 'the earlier edit and the Both — never three')
  const back = undo(both)!
  assert.deepEqual(ids(back.docs.home!), ['a'], 'one ⌘Z puts the designs back…')
  assert.equal(back.preset, 'paper', '…and the pack, in the same press')
  assert.equal(back.journal.undone, 2, 'the pointer moved past both entries')
  assert.deepEqual(Object.keys(back.journal.pending).sort(), ['home', PACK_KEY].sort())
  const earlier = undo(back.journal)!
  assert.deepEqual(ids(earlier.docs.home!), [], 'the next ⌘Z is the edit before it, whole')
  assert.equal(earlier.preset, undefined)
  const again = redo(earlier.journal)!
  assert.deepEqual(ids(again.docs.home!), ['a'])
  const forward = redo(again.journal)!
  assert.deepEqual(ids(forward.docs.home!), ['b'], 'redo takes the Both whole too')
  assert.equal(forward.preset, 'neon')
  assert.equal(forward.journal.undone, 0)
})

test(`6.3: the depth counts TRANSACTIONS — ${DEPTH} of them, two-entry ones included — and a trim never splits one`, () => {
  let j = packEdit(EMPTY_JOURNAL, 'paper', 'mono', 'grouped').journal
  j = append(j, { txn: 'grouped', docKey: 'home', before: doc(), after: doc('g') }).journal
  for (let n = 1; n < DEPTH; n += 1) j = edit(j, 'home', doc(`i${n}`), doc(`i${n + 1}`)).journal
  assert.equal(new Set(j.entries.map((e) => e.txn)).size, DEPTH, 'every transaction kept at the depth')
  assert.equal(j.entries.length, DEPTH + 1, 'the grouped one holds two entries')
  const over = edit(j, 'home', doc(), doc('over'))
  assert.deepEqual([...over.dropped].sort(), [1, 2], 'the oldest transaction went, both of its entries')
  assert.ok(!over.journal.entries.some((e) => e.txn === 'grouped'), 'never half of it')
})

test('6.3: a pack-only flush sends the preset and no doc; a doc entry keeps the docs; nothing owed sends nothing', () => {
  const switched = packEdit(EMPTY_JOURNAL, 'paper', 'tangerine').journal
  assert.deepEqual(flushPayload(switched, { home: doc('a') }, 'tangerine'), { docs: {}, preset: 'tangerine' })
  const both = edit(switched, 'home', doc(), doc('a')).journal
  assert.deepEqual(flushPayload(both, { home: doc('a') }, 'tangerine'), { docs: { home: doc('a') }, preset: 'tangerine' })
  assert.deepEqual(flushPayload(edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal, { home: doc('a') }, 'tangerine'), { docs: { home: doc('a') } }, 'the pack is sent only when owed')
  assert.deepEqual(flushPayload(EMPTY_JOURNAL, {}, 'paper'), { docs: {} })
  // the record a sign-out sends: a record owing only its pack owes, and its body carries the preset
  const record = owedOf('p1', { baseRevision: 3, docs: {}, journal: switched, preset: 'tangerine' }) as OwedRecord
  assert.deepEqual(record, { projectId: 'p1', base: 3, docs: {}, preset: 'tangerine', edits: 1, stamp: switched.stamp, upTo: maxSeq(switched) })
  assert.deepEqual(JSON.parse(sendBody(record)), { base: 3, docs: {}, preset: 'tangerine' })
})

test('6.3: our own tab-close flush is recognised with a pending pack only when the server holds this device\'s preset', () => {
  const switched = packEdit(EMPTY_JOURNAL, 'paper', 'tangerine').journal
  const local = { baseRevision: 4, docs: { home: doc('a') }, journal: switched, preset: 'tangerine' }
  assert.equal(ownFlushLanded(local, 5, { home: doc('a') }, 'tangerine'), true, 'base + 1 and the pack is ours')
  assert.equal(ownFlushLanded(local, 5, { home: doc('a') }, 'neon'), false, 'another session chose another pack')
  assert.equal(ownFlushLanded(local, 5, { home: doc('a') }), false, 'a server pack nobody read is never ours')
  // a record from before 6.3 holds no preset: an owed pack cannot be in it, and an owed doc is judged as it always was
  const before63 = { baseRevision: 4, docs: { home: doc('a') }, journal: edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal }
  assert.equal(ownFlushLanded(before63, 5, { home: doc('a') }, 'paper'), true)
})

test('6.3: a hydrate treats the pack as it treats the docs — kept with an equal revision, the server\'s otherwise, and a record from before 6.3 holds none', () => {
  const known = (id: string) => ['paper', 'tangerine', 'mono'].includes(id)
  const same = hydrationFor({ baseRevision: 4 }, 4)
  assert.equal(hydratedPreset(same, { preset: 'tangerine' }, 'paper', known), 'tangerine', 'reload, unsynced: the switched pack')
  assert.equal(hydratedPreset(hydrationFor({ baseRevision: 4 }, 5), { preset: 'tangerine' }, 'mono', known), 'mono', 'another session moved the revision')
  assert.equal(hydratedPreset(same, {}, 'mono', known), 'mono', 'a record written before 6.3: the server\'s pack')
  assert.equal(hydratedPreset(hydrationFor(null, 0), null, 'mono', known), 'mono', 'no record at all')
  assert.equal(hydratedPreset(same, { preset: 'harbor' }, 'paper', known), 'paper', 'an id this build does not hold is no pack')
})


/* ── STORY 6.4: a project's own packs are an edit too — the whole map either side, under its own key ──────────────────
   FR-E3's per-project packs, journaled like a doc (FR-D9, §AD1, AD-16): `PACK_RECORDS_KEY` maps to `style_pack.packs`, as
   `PACK_KEY` maps to `style_pack.preset`, and a New pack is the records entry and the switch in ONE transaction. */

/** a record — its shape is the engine's business, not the journal's, so any object stands in */
const record = (name: string) => ({ name }) as unknown as PackRecord
const recordsEdit = (j: Journal, before: PackRecords, after: PackRecords, txn = `t${j.nextSeq}`) => append(j, { txn, docKey: PACK_RECORDS_KEY, before, after })

test('6.4: an own pack\'s edit undoes to the map before and redoes to the map after — one entry, one edit, no doc', () => {
  const tuned = { paper: record('Paper, tuned') }
  const edited = recordsEdit(EMPTY_JOURNAL, {}, tuned).journal
  assert.equal(unsyncedEdits(edited), 1)
  const back = undo(edited)!
  assert.deepEqual(back, { journal: back.journal, docs: {}, packs: {} }, 'the map before comes back whole, and no doc or preset with it')
  assert.deepEqual(Object.keys(back.journal.pending), [PACK_RECORDS_KEY], 'the own packs are owed again')
  const forward = redo(back.journal)!
  assert.deepEqual(forward.packs, tuned)
  assert.equal(forward.preset, undefined)
})

test('6.4: a New pack — its record and the switch to it — is two entries in one transaction: one edit, one ⌘Z', () => {
  const made = { 'custom-1': record('Studio Warm') }
  const records = recordsEdit(EMPTY_JOURNAL, {}, made, 'new').journal
  const both = append(records, { txn: 'new', docKey: PACK_KEY, before: 'tangerine', after: 'custom-1' }).journal
  assert.equal(unsyncedEdits(both), 1, 'one edit, never two')
  const back = undo(both)!
  assert.deepEqual(back.packs, {}, 'one ⌘Z removes the pack…')
  assert.equal(back.preset, 'tangerine', '…and puts the previous pack back')
  assert.equal(back.journal.undone, 2)
  const forward = redo(back.journal)!
  assert.deepEqual([forward.packs, forward.preset], [made, 'custom-1'], 'and one ⇧⌘Z brings both')
})

test('6.4: the flush carries the own packs, whole, only when they are owed — beside the docs and the preset, in one body', () => {
  const made = { 'custom-1': record('Studio Warm') }
  const edited = recordsEdit(EMPTY_JOURNAL, {}, made).journal
  assert.deepEqual(flushPayload(edited, { home: doc('a') }, 'paper', made), { docs: {}, packs: made })
  const all = append(edit(edited, 'home', doc(), doc('a')).journal, { txn: 'x', docKey: PACK_KEY, before: 'paper', after: 'custom-1' }).journal
  assert.deepEqual(flushPayload(all, { home: doc('a') }, 'custom-1', made), { docs: { home: doc('a') }, preset: 'custom-1', packs: made })
  assert.deepEqual(flushPayload(edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal, { home: doc('a') }, 'paper', made), { docs: { home: doc('a') } }, 'packs are sent only when owed')
  // an empty map is a real value — every own pack reset — and is sent as one
  assert.deepEqual(flushPayload(recordsEdit(EMPTY_JOURNAL, made, {}).journal, {}, 'paper', {}), { docs: {}, packs: {} })
  // the sign-out's record and body carry them too
  const owed = owedOf('p1', { baseRevision: 3, docs: {}, journal: edited, packs: made }) as OwedRecord
  assert.deepEqual(owed.packs, made)
  assert.deepEqual(JSON.parse(sendBody(owed)), { base: 3, docs: {}, packs: made })
})

test('6.4: our own tab-close flush is recognised with owed own packs only when the server holds this device\'s very map', () => {
  const made = { 'custom-1': record('Studio Warm') }
  const local = { baseRevision: 4, docs: {}, journal: recordsEdit(EMPTY_JOURNAL, {}, made).journal, packs: made }
  assert.equal(ownFlushLanded(local, 5, {}, 'paper', { 'custom-1': record('Studio Warm') }), true, 'base + 1 and the map is ours, whatever object holds it')
  assert.equal(ownFlushLanded(local, 5, {}, 'paper', { 'custom-1': record('Another') }), false, 'another session saved other packs')
  assert.equal(ownFlushLanded(local, 5, {}, 'paper'), false, 'packs nobody read are never ours')
  assert.equal(ownFlushLanded(local, 6, {}, 'paper', made), false, 'two writes past the base is not our one')
})

test('6.4: a hydrate keeps this device\'s own packs with an equal revision, the server\'s otherwise — and a record from before 6.4 takes the server\'s', () => {
  const mine = { 'custom-1': record('Studio Warm') }
  const cloud = { paper: record('Paper, tuned') }
  assert.equal(hydratedPacks(hydrationFor({ baseRevision: 4 }, 4), { packs: mine }, cloud), mine, 'reload, unsynced: this device\'s')
  assert.equal(hydratedPacks(hydrationFor({ baseRevision: 4 }, 5), { packs: mine }, cloud), cloud, 'another session moved the revision')
  assert.equal(hydratedPacks(hydrationFor({ baseRevision: 4 }, 4), {}, cloud), cloud, 'a record from before 6.4 holds none')
  assert.equal(hydratedPacks(hydrationFor(null, 0), null, cloud), cloud, 'no record at all')
  // and a record from before 6.4 owes nothing of packs: its journal has no such key, so the flush sends none
  assert.deepEqual(flushPayload(edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal, { home: doc('a') }, 'paper'), { docs: { home: doc('a') } })
})

/* ── Story 7.13 — THE CARD DESIGNS, an edit like the pack's (FR-Q7, FR-D9, §AD1, AD-16) ─────────────────────────────────

   `CARDS_KEY` maps to `project_treatments.card_designs`, its entries' `before` and `after` the WHOLE record, so a value change
   and a card's reset are each one entry, one ⌘Z, and the flush sends the record in the docs' one compare-and-set. */

const cardsEdit = (j: Journal, before: CardDesigns, after: CardDesigns) => append(j, { txn: `t${j.nextSeq}`, docKey: CARDS_KEY, before, after })

test('(7.13) a card value is one entry under CARDS_KEY; ⌘Z restores the whole record, ⌘⇧Z puts it back — and a reset is one entry too', () => {
  const tinted = { callout: { colours: 'tokens', background: 'tint' } }
  const one = cardsEdit(EMPTY_JOURNAL, {}, { callout: { colours: 'tokens' } })
  const two = cardsEdit(one.journal, { callout: { colours: 'tokens' } }, tinted)
  const reset = cardsEdit(two.journal, tinted, {})
  assert.equal(reset.journal.entries.length, 3, 'two values and a reset: three edits, each one entry')
  const back = undo(reset.journal)
  assert.deepEqual(back?.cards, tinted, 'the reset undone brings every value back')
  assert.deepEqual(back?.docs, {}, 'no doc is touched')
  assert.deepEqual(Object.keys(back?.journal.pending ?? {}), [CARDS_KEY])
  assert.deepEqual(redo(back?.journal as Journal)?.cards, {})
  // CARDS_KEY is never a template key: the flush sends it as `cards`, never as a doc
  assert.notEqual(CARDS_KEY, PACK_KEY)
  assert.notEqual(CARDS_KEY, PACK_RECORDS_KEY)
})

test('(7.13) the flush sends the card designs, whole, only while CARDS_KEY is owed — beside the docs, in one payload', () => {
  const designs = { toggle: { chevron: 'left' } }
  const owed = cardsEdit(EMPTY_JOURNAL, {}, designs).journal
  assert.deepEqual(flushPayload(owed, {}, undefined, undefined, designs), { docs: {}, cards: designs })
  // with a doc owed too: both, one call
  const both = edit(owed, 'home', doc('a'), doc('a', 'b')).journal
  assert.deepEqual(flushPayload(both, { home: doc('a', 'b') }, undefined, undefined, designs), { docs: { home: doc('a', 'b') }, cards: designs })
  // the control: nothing owed under CARDS_KEY sends no cards, whatever the editor holds
  assert.deepEqual(flushPayload(edit(EMPTY_JOURNAL, 'home', doc('a'), doc('b')).journal, { home: doc('b') }, undefined, undefined, designs), { docs: { home: doc('b') } })
  // the sign-out's record and body carry them too
  const record = owedOf('p', { baseRevision: 3, docs: {}, journal: owed, cards: designs })
  assert.deepEqual(record?.cards, designs)
  assert.deepEqual(JSON.parse(sendBody(record as OwedRecord)), { base: 3, docs: {}, cards: designs })
})

test('(7.13) a hydrate keeps this device\'s card designs where its record is kept, the server\'s otherwise; our own flush is recognised by the record', () => {
  const mine = { callout: { emoji: 'off' } }
  const cloud = { bookmark: { side: 'left' } }
  assert.deepEqual(hydratedCards({ kind: 'local' }, { cards: mine }, cloud), mine)
  assert.deepEqual(hydratedCards({ kind: 'cloud' }, { cards: mine }, cloud), cloud)
  assert.deepEqual(hydratedCards({ kind: 'local' }, null, cloud), cloud, 'a record from before 7.13 holds none')
  const owed = cardsEdit(EMPTY_JOURNAL, {}, mine).journal
  const local = { baseRevision: 4, docs: {}, journal: owed, cards: mine }
  assert.equal(ownFlushLanded(local, 5, {}, undefined, undefined, mine), true)
  assert.equal(ownFlushLanded(local, 5, {}, undefined, undefined, cloud), false, 'another session\'s record is no flush of ours')
})

test('Story 7.16b — withoutDoc drops a gone template\'s work: its entries, its pending mark and its undo steps; every other key stands', () => {
  const gone = 'custom:custom-landing.hbs'
  let j = edit(EMPTY_JOURNAL, 'home', doc(), doc('a')).journal
  j = edit(j, gone, doc(), doc('b')).journal
  j = edit(j, 'post', doc(), doc('c')).journal
  j = edit(j, gone, doc('b'), doc('b', 'd')).journal
  // one undone at the tail — the gone key's last entry — and one more undone that is not the gone key's
  j = (undo(j) as { journal: Journal }).journal
  j = (undo(j) as { journal: Journal }).journal
  assert.equal(j.undone, 2)
  const out = withoutDoc(j, gone)
  assert.deepEqual(out.entries.map((e) => e.docKey), ['home', 'post'])
  assert.ok(!Object.hasOwn(out.pending, gone), 'nothing of it is owed')
  assert.ok(Object.hasOwn(out.pending, 'home') && Object.hasOwn(out.pending, 'post'), 'every other key is still owed')
  // the pointer keeps its place: Post's edit is still the one undone, and redo puts it back
  assert.equal(out.undone, 1)
  assert.deepEqual(Object.keys((redo(out) as { docs: Record<string, ProjectDoc> }).docs), ['post'])
  // THE CONTROL: a key the journal never touched leaves it as it was, field for field
  assert.deepEqual(withoutDoc(j, 'tag'), j)
})

/* ── STORY 7.17 — DW-370, R-258: Routes & Templates tells an editor open in this browser what it moved, and the editor takes
   it in from its own base ─────────────────────────────────────────────────────────────────────────────────────────── */

const EDITOR = 'app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx'
const MANAGER = 'app/(app)/app/(authed)/projects/[id]/routes/routes-manager.tsx'
const ROUTES_ACTIONS = 'app/(app)/app/(authed)/projects/[id]/routes/actions.ts'

test('7.17 (DW-370): takeMoves applies the moves in order from the base the editor holds — and a move from another base takes nothing', () => {
  const KEY = 'custom:custom-tutorials-list.hbs'
  const made: Move = { from: 7, to: 8, docs: { [KEY]: doc('grid') }, gone: [] }
  // a new template's doc: the base moves, the doc arrives
  assert.deepEqual(takeMoves(7, [made]), { base: 8, docs: { [KEY]: doc('grid') }, gone: [] })
  // a delete: the key goes; an Undo after it in the same list brings the doc back — the later move outranks
  const del: Move = { from: 8, to: 9, docs: {}, gone: [KEY] }
  assert.deepEqual(takeMoves(8, [del]), { base: 9, docs: {}, gone: [KEY] })
  assert.deepEqual(takeMoves(7, [made, del]), { base: 9, docs: {}, gone: [KEY] })
  assert.deepEqual(takeMoves(8, [del, { from: 9, to: 10, docs: { [KEY]: doc('grid') }, gone: [] }]), { base: 10, docs: { [KEY]: doc('grid') }, gone: [] })
  // a leftover cleared before the new doc (insertTemplate, then writeListedStart): the doc stands, nothing gone
  assert.deepEqual(takeMoves(7, [{ from: 7, to: 8, docs: {}, gone: [KEY] }, { from: 8, to: 9, docs: { [KEY]: doc('g') }, gone: [] }]), { base: 9, docs: { [KEY]: doc('g') }, gone: [] })
  // THE CONTROL: a move whose `from` is not this editor's base takes nothing, so R-253's 409 follows at the next save
  assert.equal(takeMoves(6, [made]), null)
  assert.equal(takeMoves(8, [made]), null, 'a move this editor is already past')
  assert.equal(takeMoves(7, []), null)
})

test('7.17 (DW-370): only a well-formed moved message is read, on its own channel beside the sign-out\'s', () => {
  const moves: Move[] = [{ from: 3, to: 4, docs: { 'custom:custom-a.hbs': doc('x') }, gone: ['custom:custom-b.hbs'] }]
  const told = movedMessage('p1', moves)
  assert.deepEqual(told, { type: 'moved', project: 'p1', moves })
  assert.equal(isMovedMessage(told), true)
  assert.equal(isMovedMessage(structuredClone(told)), true, 'as BroadcastChannel delivers it')
  for (const junk of [null, 'moved', { ...told, type: 'sent' }, { ...told, project: 1 }, { ...told, moves: 'x' },
    { ...told, moves: [{ ...moves[0], from: '3' }] }, { ...told, moves: [{ ...moves[0], to: 3 }] }, { ...told, moves: [{ ...moves[0], gone: [1] }] },
    { ...told, moves: [{ ...moves[0], docs: { k: { nope: true } } }] }, { ...told, moves: [{ ...moves[0], docs: [] }] }]) {
    assert.equal(isMovedMessage(junk), false, JSON.stringify(junk))
  }
  assert.notEqual(MOVED_CHANNEL('p1'), SENT_CHANNEL('p1'))
})

test('7.17 (DW-370): the routes page posts every answer\'s moves, and the editor holding the lock takes them in, keeping its journal', () => {
  const manager = readFileSync(MANAGER, 'utf8')
  assert.match(manager, /const moved = result\.moved \?\? \[\]\s+if \(\('error' in result && moved\.length === 0\) \|\| typeof BroadcastChannel === 'undefined'\) return result/,
    'a success is told even when it moved nothing (the Review); a refusal only when it moved something')
  assert.match(manager, /channel\.postMessage\(movedMessage\(projectId, moved\)\)/)
  // every action the page calls goes through `told`, and nothing else posts or calls an action raw
  const calls = [...manager.matchAll(/await (saveRoutes|deleteTemplate|createTemplate|restoreTemplate|undo\.run)\(/g)]
  assert.ok(calls.length > 0)
  for (const call of calls) assert.equal(manager.slice(call.index! - 'told(projectId, '.length, call.index), 'told(projectId, ', call[0])
  // the actions: every move recorded, every answer — a refusal included — carrying them
  const actions = readFileSync(ROUTES_ACTIONS, 'utf8')
  assert.match(actions, /const move: Move = \{ from: base, to: answer\.revision, docs, gone \}\s+moved\.push\(move\)/)
  for (const name of ['saveRoutes', 'createTemplate', 'deleteTemplate', 'restoreTemplate']) {
    const at = actions.indexOf(`export async function ${name}(`)
    const body = actions.slice(at, actions.indexOf('\n}\n', at))
    assert.match(body, /return withMoved\(\{ ok: true/, `${name}: its success carries what it moved`)
  }
  // the delete's move names the key it took, so the editor drops it
  assert.match(actions, /if \(held && !\(await syncDocs\(sb, id, \{\}, moved, \[key\]\)\)\)/)
  // the editor: its own channel, the holder alone, from its own base, the left path, the record, the refresh, the dialog
  const editor = readFileSync(EDITOR, 'utf8')
  const at = editor.indexOf('heardMoved.current = (message) => {')
  const heard = editor.slice(at, editor.indexOf('\n  }\n', at))
  assert.match(heard, /if \(!isMovedMessage\(message\) \|\| message\.project !== project\.id \|\| !latest\.current\.lock\.holder\) return/, 'a reader tab ignores it')
  assert.match(heard, /if \(message\.moves\.length === 0\) \{\s+router\.refresh\(\)\s+return\s+\}/, 'a success that moved no doc re-reads the page alone (the Review)')
  assert.match(heard, /const took = takeMoves\(base\.current, message\.moves\)\s+if \(took === null\) \{\s+if \(inFlight\.current\) heldMoves\.current\.push\(\.\.\.message\.moves\)\s+return\s+\}\s+base\.current = took\.base/,
    'a move from another base takes nothing — held only while this editor\'s own save is out (the Review)')
  // the Review: the held moves are taken once the save's answer has set the base, in `flush`'s `finally`, before an owed re-flush
  assert.match(editor, /\} finally \{\s+inFlight\.current = false\s+(\/\/[^\n]*\n\s+)*const held = heldMoves\.current\s+heldMoves\.current = \[\]\s+if \(held\.length > 0\) heardMoved\.current\(movedMessage\(project\.id, held\)\)\s+if \(again\.current\)/)
  // the Review: a doc this editor still owes keeps the editor's own, and only a Routes Manager canvas is taken in
  assert.match(heard, /const incoming = Object\.fromEntries\(Object\.entries\(took\.docs\)\.filter\(\(\[k\]\) => isRouteKey\(k\) && !Object\.hasOwn\(journal\.pending, k\)\)\)/)
  assert.match(heard, /\.\.\.incoming \}/)
  assert.match(heard, /gone\.reduce\(withoutDoc, latest\.current\.journal\)/, 'the gone keys through the left path, the rest of the journal kept')
  assert.doesNotMatch(heard, /EMPTY_JOURNAL|dropJournal|designated\(/, 'the journal is never cleared, and the docs are the server\'s as judged')
  assert.match(heard, /store\(journal, docs, latest\.current\.auto\)\s+router\.refresh\(\)/)
  assert.match(heard, /if \(conflict\.current\?\.open\) \{\s+conflict\.current\.close\(\)\s+setConflicted\(false\)\s+void flush\('change'\)/)
  assert.match(editor, /new BroadcastChannel\(MOVED_CHANNEL\(project\.id\)\)\s+\} catch \{\s+return\s+\}\s+channel\.onmessage = \(event: MessageEvent<unknown>\) => heardMoved\.current\(event\.data\)/)
  // a 409 that answers a base the editor has since moved past is sent again, never the dialog
  assert.match(editor, /if \(base\.current !== sentBase\) \{\s+queueMicrotask\(\(\) => void flush\('change'\)\)\s+return\s+\}/)
})

test('7.27b\'s Review: a kept doc still showing a stand-in the server no longer draws, with nothing owed, is the server\'s', () => {
  const grid = (designId: string, parked: Record<string, unknown> = {}) => ({ instanceId: 'g', designId, layerName: 'Grid', content: {}, controls: {}, data: {}, darkOverrides: {}, parkedControls: parked })
  const server = { schemaVersion: 1, instances: [grid('a17/99')] } as unknown as ProjectDoc
  // the record the rollback's hydrate saved: Three Up standing in, the original parked under its own id
  const kept = { schemaVersion: 1, instances: [grid('a17/1', { 'a17/99': { controls: { 'per-row': 'two' }, darkOverrides: {} } })] } as unknown as ProjectDoc
  assert.equal(hydratedDoc('home', kept, server, { pending: {} }), server, 'the app holds a17/99 again: the server\'s doc')
  assert.equal(hydratedDoc('home', kept, server, { pending: { home: 3 } }), kept, 'something owed on that doc: the record\'s, the customer\'s edit')
  assert.equal(hydratedDoc('home', kept, server, { pending: { post: 3 } }), server, 'owed on another doc only: still the server\'s')
  // the controls: a ring switch the server already holds, a doc the server lacks, and a record matching the server keep the record
  const switched = { schemaVersion: 1, instances: [grid('a17/1', { 'a17/2': { controls: {}, darkOverrides: {} } })] } as unknown as ProjectDoc
  assert.equal(hydratedDoc('home', switched, switched, { pending: {} }), switched)
  assert.equal(hydratedDoc('home', kept, undefined, { pending: {} }), kept)
  assert.equal(hydratedDoc('home', kept, { schemaVersion: 1, instances: [grid('a17/1', { 'a17/99': { controls: {}, darkOverrides: {} } })] } as unknown as ProjectDoc, { pending: {} }), kept, 'the rollback still on: both show the stand-in')
})

