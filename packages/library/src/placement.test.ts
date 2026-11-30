import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byCategory, categoryOf, compilesTo, CONTEXTS_BY_TARGET, isPlaceable, NON_PLACEABLE, offeredOn, paywallRing, placementRefusal, POST_CONTENT, POST_HEADER, ringFor, samePartition } from './placement.ts'
import { MEMBERSHIP_FILES, PAYWALL_TARGET, ROUTE_TEMPLATE_TARGET, type BindingContext, type Surface } from './vocabulary.ts'
import headerDesign from '../designs/a1/1/design.json' with { type: 'json' }
import heroDesign from '../designs/a4/13/design.json' with { type: 'json' }
import feedDesign from '../designs/a17/1/design.json' with { type: 'json' }
import bandDesign from '../designs/a22/1/design.json' with { type: 'json' }
import postHeaderDesign from '../designs/a24/1/design.json' with { type: 'json' }

// Story 5.4 — the matrix's placement rows. Neither rule can be exercised on the deployed editor, because
// `packages/library/designs/` holds no A25, A32, A33 or A34 design: this is their whole proof.

test('every non-placeable treatment is refused, and an ordinary design is not', () => {
  for (const category of NON_PLACEABLE) {
    for (const n of [1, 2, 12]) assert.equal(isPlaceable(`${category}/${n}`), false, `${category}/${n}`)
  }
  for (const id of ['a1/1', 'a4/13', 'a17/1', 'a22/1', 'a24/1', 'a25/1', 'a31/6']) {
    assert.equal(isPlaceable(id), true, id)
  }
})

test('an id that is not {category}/{n} is not placeable and has no category', () => {
  for (const id of ['', 'a32', 'A32/1', 'a32/', '../a32/1', 'a1/1/2']) {
    assert.equal(categoryOf(id), '', id)
    assert.equal(isPlaceable(id), false, id)
  }
})

test('a first Post Content is allowed; a second is refused with the sentence', () => {
  assert.equal(placementRefusal(`${POST_CONTENT}/1`, []), null)
  assert.equal(placementRefusal('a25/1', ['a24/1', 'a26/2']), null, 'a post header and a post footer are not the article')
  assert.equal(placementRefusal('a25/7', ['a24/1', 'a25/1']), 'this layout already prints the article')
  // any design of the category counts, and the one being placed is not compared with itself by id
  assert.equal(placementRefusal('a25/1', ['a25/1']), 'this layout already prints the article')
})

test('(7.3) POST_HEADER is A24\'s category: every A24 design is one, and no other design is', () => {
  for (const id of ['a24/1', 'a24/2', 'a24/12']) assert.equal(categoryOf(id), POST_HEADER, id)
  for (const id of ['a25/1', 'a2/4', 'a241/1', 'a24', '']) assert.notEqual(categoryOf(id), POST_HEADER, id)
})

test('an ordinary design is unaffected, however many are already there', () => {
  assert.equal(placementRefusal('a17/1', ['a17/1', 'a17/1', 'a25/1']), null)
  assert.equal(placementRefusal('a1/1', ['a25/1']), null)
})

test('a non-placeable treatment answers no sentence: it is absent, not refused (UX-DR3)', () => {
  for (const category of NON_PLACEABLE) assert.equal(placementRefusal(`${category}/1`, ['a25/1']), null, category)
})

// ─── Story 5.10 — the bindingContext half, the numeric order, and the one query the Section Picker reads ──────────

const entry = (id: string, bindingContext: BindingContext[], compileTarget: string[]) => ({ id, bindingContext, compileTarget })

test('CONTEXTS_BY_TARGET is appendix B1 §3 plus §5, and R-7 holds §5 off the two templates that must not query', () => {
  // §3's master matrix, row by row — the native half
  assert.deepEqual([...CONTEXTS_BY_TARGET('default.hbs')].sort(), ['authors', 'none', 'posts', 'tags', 'tiers'])
  assert.ok(CONTEXTS_BY_TARGET('home.hbs').includes('posts') && CONTEXTS_BY_TARGET('index.hbs').includes('posts'))
  // §3a's wrapper rule: the resource is `post` on BOTH, and what differs is the product, which compileTarget says
  assert.deepEqual([...CONTEXTS_BY_TARGET('post.hbs')].sort(), [...CONTEXTS_BY_TARGET('page.hbs')].sort())
  assert.ok(CONTEXTS_BY_TARGET('post.hbs').includes('post') && !CONTEXTS_BY_TARGET('home.hbs').includes('post'))
  assert.ok(CONTEXTS_BY_TARGET('tag.hbs').includes('tag') && CONTEXTS_BY_TARGET('author.hbs').includes('author'))
  // R-7: no §5 resource on either, and each keeps its own
  for (const file of ['error.hbs', 'private.hbs']) {
    for (const c of ['posts', 'tags', 'authors', 'tiers']) assert.ok(!CONTEXTS_BY_TARGET(file).includes(c as BindingContext), `${c} on ${file}`)
  }
  assert.deepEqual([...CONTEXTS_BY_TARGET('error.hbs')].sort(), ['error', 'none'])
  assert.deepEqual([...CONTEXTS_BY_TARGET('private.hbs')].sort(), ['none', 'private'])
  // a Routes-Manager template carries nothing natively and reaches §5 through a get (§3, the custom-route row)
  assert.deepEqual([...CONTEXTS_BY_TARGET('custom-signup.hbs')].sort(), ['authors', 'none', 'posts', 'tags', 'tiers'])
  // `none` is on every row: a design that binds no resource fits anywhere
  for (const file of ['default.hbs', 'home.hbs', 'post.hbs', 'error.hbs', 'private.hbs', 'custom-x.hbs']) {
    assert.ok(CONTEXTS_BY_TARGET(file).includes('none'), file)
  }
})

test('offeredOn is the three conditions together, and each of them alone is enough to withhold a design', () => {
  assert.equal(offeredOn(entry('a17/1', ['posts'], ['home.hbs']), 'home.hbs'), true)
  // wrong template
  assert.equal(offeredOn(entry('a17/1', ['posts'], ['home.hbs']), 'post.hbs'), false)
  // wrong resource: the target is listed, and the context is not there
  assert.equal(offeredOn(entry('a17/1', ['posts'], ['home.hbs', 'error.hbs']), 'error.hbs'), false)
  // non-placeable: a treatment is never offered, however well it fits
  assert.equal(offeredOn(entry('a33/1', ['none'], ['post.hbs']), 'post.hbs'), false)
  // a design that binds nothing is offered wherever it compiles
  assert.equal(offeredOn(entry('a1/1', ['none'], ['default.hbs']), 'default.hbs'), true)
})

test('byCategory is NUMERIC — a17 after a4, which a string sort gets wrong', () => {
  assert.deepEqual(['a17', 'a4', 'a1', 'a22', 'a24'].sort(byCategory), ['a1', 'a4', 'a17', 'a22', 'a24'])
  assert.deepEqual(['a3', 'a30', 'a2'].sort(byCategory), ['a2', 'a3', 'a30'])
  // anything that is not `a{n}` sorts after everything that is, by its own name
  assert.deepEqual(['zz', 'a9', 'aa'].sort(byCategory), ['a9', 'aa', 'zz'])
})

// ─── Story 5.11 — the RING (FR-D19, FR-D13). Neither arm can be exercised on the deployed editor either:
//     `packages/library/designs/` holds one design per category, so every ring in the shipped library has
//     length 1 and the partition rule would be asserted vacuously. This, and the three-design fixture the
//     app's own tests use, are its whole proof.

const ringDesign = (id: string, over: Partial<{ bindingContext: BindingContext[]; compileTarget: string[]; surface: Surface }> = {}) => ({
  id,
  bindingContext: ['none'] as BindingContext[],
  compileTarget: ['home.hbs'],
  ...over,
})

test('a ring is its category, every design of it, in {n} order — and it holds the design it started from', () => {
  const all = [ringDesign('a17/10'), ringDesign('a17/2'), ringDesign('a4/1'), ringDesign('a17/1')]
  assert.deepEqual(ringFor(all, all[1]!).map((e) => e.id), ['a17/1', 'a17/2', 'a17/10'], 'a string sort would put 10 before 2')
  assert.deepEqual(ringFor(all, all[2]!).map((e) => e.id), ['a4/1'], 'a category of one is a ring of one, never empty')
})

test('the partition is bindingContext AND compileTarget AND surface, as SETS and not as an intersection', () => {
  const base = ringDesign('a29/1', { bindingContext: ['tag'], compileTarget: ['tag.hbs'] })
  const same = ringDesign('a29/2', { bindingContext: ['tag'], compileTarget: ['tag.hbs'] })
  // A29's tag design and its author design are ONE category and TWO rings
  const author = ringDesign('a29/3', { bindingContext: ['author'], compileTarget: ['author.hbs'] })
  // A31's error page against its private page: the same binding set, a different file
  const narrower = ringDesign('a29/4', { bindingContext: ['tag'], compileTarget: ['tag.hbs', 'author.hbs'] })
  assert.equal(samePartition(base, same), true)
  assert.equal(samePartition(base, author), false)
  assert.equal(samePartition(base, narrower), false, 'a wider target set is a different ring: a swap must not take a section off a template it is already on')
  // order does not matter — they are sets
  assert.equal(samePartition(narrower, ringDesign('a29/5', { bindingContext: ['tag'], compileTarget: ['author.hbs', 'tag.hbs'] })), true)
  assert.deepEqual(ringFor([base, same, author, narrower], base).map((e) => e.id), ['a29/1', 'a29/2'])
})

test("A30's surface partitions a ring, and nothing declares one today", () => {
  const signup = ringDesign('a30/1', { surface: 'signup' })
  const signin = ringDesign('a30/2', { surface: 'signin' })
  const second = ringDesign('a30/3', { surface: 'signup' })
  const undeclared = ringDesign('a30/4')
  assert.deepEqual(ringFor([signup, signin, second, undeclared], signup).map((e) => e.id), ['a30/1', 'a30/3'])
  assert.equal(samePartition(signup, undeclared), false, 'a declared surface and none are two rings')
  assert.deepEqual(ringFor([signup, signin, second, undeclared], undeclared).map((e) => e.id), ['a30/4'])
})

test('a non-placeable treatment is never in a ring, and has none of its own (UX-DR3)', () => {
  const treatments = NON_PLACEABLE.map((c) => ringDesign(`${c}/1`))
  const ordinary = ringDesign('a17/1')
  assert.deepEqual(ringFor([...treatments, ordinary], ordinary).map((e) => e.id), ['a17/1'])
  for (const t of treatments) assert.deepEqual(ringFor([...treatments, ordinary], t), [], t.id)
})

test('a malformed id has no ring, and cannot drag one in with it', () => {
  const junk = ringDesign('../a17/1')
  assert.deepEqual(ringFor([junk, ringDesign('a17/1')], junk), [])
  assert.equal(samePartition(junk, junk), false)
})

// ─── Story 5.16 — a design that may sit on Home may sit on its page 2 (R-179, `templates.js:67`) ─────────────────
//
// Ghost hands `home.hbs` and `index.hbs` the same posts and pagination, so Home's page 2 — an exact copy of page 1 until
// it is changed — must be able to hold every design page 1 holds. The two real designs are read from their own
// descriptors, so the day either one's targets move this test follows rather than lying.

test('compilesTo: a design listing home.hbs may sit on index.hbs, and the widening reaches no other file', () => {
  // a17/1 lists both files — the control: nothing is widened for it
  assert.ok(feedDesign.compileTarget.includes('home.hbs') && feedDesign.compileTarget.includes('index.hbs'), 'the control: a17/1 lists both')
  assert.equal(compilesTo(feedDesign.compileTarget, 'index.hbs'), true)
  // a22/1 lists home.hbs and NOT index.hbs: it may sit on Home's page 2 all the same
  assert.ok(bandDesign.compileTarget.includes('home.hbs') && !bandDesign.compileTarget.includes('index.hbs'), 'the control: a22/1 lists home.hbs alone')
  assert.equal(compilesTo(bandDesign.compileTarget, 'index.hbs'), true)
  // ONE widening, in ONE direction: index.hbs does not open home.hbs, and home.hbs opens nothing else
  assert.equal(compilesTo(['index.hbs'], 'home.hbs'), false)
  for (const file of ['tag.hbs', 'author.hbs', 'post.hbs', 'default.hbs', 'error.hbs']) {
    assert.equal(compilesTo(['home.hbs'], file), false, file)
  }
  // and everything a design lists is still a file it sits on
  for (const file of bandDesign.compileTarget) assert.equal(compilesTo(bandDesign.compileTarget, file), true, file)
})

test('offeredOn asks the same rule: the Section Picker on Home\'s page 2 offers what Home offers', () => {
  const band = entry('a22/1', bandDesign.bindingContext as BindingContext[], bandDesign.compileTarget)
  assert.equal(offeredOn(band, 'home.hbs'), true)
  assert.equal(offeredOn(band, 'index.hbs'), true, 'a Home design is offered on page 2')
  assert.equal(offeredOn(entry('a4/13', ['none'], ['home.hbs']), 'index.hbs'), true)
  // and a design that sits on neither is still withheld there
  assert.equal(offeredOn(entry('a24/1', ['post'], ['post.hbs']), 'index.hbs'), false)
})

// ─── Story 7.16b (DW-126) — a design reaches every Routes Manager template by listing ROUTE_TEMPLATE_TARGET ─────────────
//
// The real descriptors again, so the day a design's targets move this follows rather than lying. Routine call 3: a4/13
// and a22/1 gain the target; a17/1 does not (its pagination is fatal off a paginated target, R-7), nor a24/1 (it binds
// `post`, which a route's root never carries, F1).

test('compilesTo: ROUTE_TEMPLATE_TARGET opens every Routes Manager file, and never a membership file or another template', () => {
  for (const file of ['custom-landing.hbs', 'custom-landing-test.hbs', 'custom-x2.hbs']) {
    assert.equal(compilesTo([ROUTE_TEMPLATE_TARGET], file), true, file)
  }
  // THE CONTROL: the same list reaches no membership file and no standard template
  for (const file of [...MEMBERSHIP_FILES, 'home.hbs', 'index.hbs', 'page.hbs', 'post.hbs', 'default.hbs']) {
    assert.equal(compilesTo([ROUTE_TEMPLATE_TARGET], file), false, file)
  }
  // a membership file is reached by naming it, as A30's designs do
  assert.equal(compilesTo(['custom-signup.hbs'], 'custom-signup.hbs'), true)
  assert.equal(compilesTo(['custom-signup.hbs'], 'custom-landing.hbs'), false)
})

test('offeredOn: a4/13, a22/1 and (Story 7.16c) a17/1 are offered on a Routes Manager canvas and not on Signup; a24/1 never is', () => {
  const real = (id: string, d: { bindingContext: readonly string[]; compileTarget: readonly string[] }) => entry(id, d.bindingContext as BindingContext[], [...d.compileTarget])
  const hero = real('a4/13', heroDesign)
  const band = real('a22/1', bandDesign)
  // Story 7.16c (routine call 3) — the library's only feed goes on EVERY Routes Manager template: the main feed of a listed
  // one, a secondary feed elsewhere, so a route change never strands it — and still never on a membership file
  const feed = real('a17/1', feedDesign)
  for (const e of [hero, band, feed]) {
    assert.ok(e.compileTarget.includes(ROUTE_TEMPLATE_TARGET), `${e.id} lists the target (routine call 3)`)
    assert.equal(offeredOn(e, 'custom-landing.hbs'), true, `${e.id} on a Routes Manager canvas`)
    assert.equal(offeredOn(e, 'custom-signup.hbs'), false, `${e.id} on a membership canvas`)
  }
  assert.equal(feedDesign.compileTarget.at(-1), ROUTE_TEMPLATE_TARGET, 'a17/1 lists the brace LAST, so the render matrix\'s axis (compileTarget[0]) stays home.hbs')
  // never offered there — and the control is that each IS offered where it belongs
  for (const [e, home] of [[real('a24/1', postHeaderDesign), 'post.hbs']] as const) {
    assert.equal(offeredOn(e, 'custom-landing.hbs'), false, `${e.id} on a Routes Manager canvas`)
    assert.equal(offeredOn(e, home), true, `the control: ${e.id} on ${home}`)
  }
  // the site-wide header is the site doc's, never the route canvas's own (it lands in the site doc)
  assert.equal(offeredOn(real('a1/1', headerDesign), 'custom-landing.hbs'), false)
  assert.equal(offeredOn(real('a1/1', headerDesign), 'default.hbs'), true)
})

// ─── Story 7.27b — a SUPERSEDED design: hidden from the Picker and from every ring but its own (FR-J14) ─────────────

test('7.27b: a superseded design is absent from offeredOn on every file, and the set defaults to the record\'s', () => {
  const gone = new Set(['a17/1'])
  for (const file of ['home.hbs', 'index.hbs', 'tag.hbs', 'author.hbs', 'custom-anything.hbs']) {
    assert.equal(offeredOn(entry('a17/1', ['posts'], ['home.hbs', 'tag.hbs', 'author.hbs', ROUTE_TEMPLATE_TARGET]), file, gone), false, file)
  }
  // the control: the same design, nothing superseded, is offered — and the record supersedes nothing today
  assert.equal(offeredOn(entry('a17/1', ['posts'], ['home.hbs']), 'home.hbs', new Set()), true)
  assert.equal(offeredOn(entry('a17/1', ['posts'], ['home.hbs']), 'home.hbs'), true, 'SUPERSEDED holds no design today')
  // another design of the category stays offered
  assert.equal(offeredOn(entry('a17/2', ['posts'], ['home.hbs']), 'home.hbs', gone), true)
})

test('7.27b: a superseded design leaves every other ring of its category, and stays in its own', () => {
  const all = [ringDesign('a17/1'), ringDesign('a17/2'), ringDesign('a17/3')]
  const gone = new Set(['a17/1'])
  assert.deepEqual(ringFor(all, all[1]!, gone).map((e) => e.id), ['a17/2', 'a17/3'], 'another a17 design\'s ring leaves it out')
  assert.deepEqual(ringFor(all, all[0]!, gone).map((e) => e.id), ['a17/1', 'a17/2', 'a17/3'], 'a placed a17/1 keeps itself in its own ring')
  // the control: with nothing superseded, every ring holds all three
  assert.deepEqual(ringFor(all, all[1]!, new Set()).map((e) => e.id), ['a17/1', 'a17/2', 'a17/3'])
})

test('7.27b\'s Review: the paywall\'s ring leaves a superseded design out too, but for the one the canvas holds', () => {
  const pay = (id: string) => ({ ...ringDesign(id), compileTarget: [PAYWALL_TARGET] })
  const all = [pay('a32/1'), pay('a32/2'), ringDesign('a17/1')]
  const gone = new Set(['a32/1'])
  assert.deepEqual(paywallRing(all, undefined, gone).map((e) => e.id), ['a32/2'], 'an untouched paywall is never offered it')
  assert.deepEqual(paywallRing(all, 'a32/1', gone).map((e) => e.id), ['a32/1', 'a32/2'], 'the canvas holding it keeps it')
  // the control: nothing superseded, both — and the record supersedes nothing today
  assert.deepEqual(paywallRing(all, undefined, new Set()).map((e) => e.id), ['a32/1', 'a32/2'])
  assert.deepEqual(paywallRing(all).map((e) => e.id), ['a32/1', 'a32/2'])
})
