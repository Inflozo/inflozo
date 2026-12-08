import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/* THE AUDITOR FOR THE OWNER'S TEST OF STORY 3.4 — both findings, and the reason each is a test
   rather than a note. He asked for a thorough check AND for it to hold in every future story:
   "Please do a thorough check and ensure this is included in all future specs and stories."
   A rule with no check is the state that produced the findings — the loading rule was already
   written down in DESIGN.md and the busy pattern was already in three files, and neither reached
   the fourth. A propagation list cannot audit itself (standing rule 7); this walks the tree.

   READ out of the files, not imported: `node --test` strips types but cannot load `.tsx`, which
   is why every pure test in this repo lives on a `lib/*.ts` and the two that must see components
   read their source (`kit-button.test.ts` is the pattern).

   NOTHING HERE IS A COUNT. Both tests derive their subjects from the directory tree, so a new
   route or a new form is covered the day it lands rather than the day someone remembers to add
   a row (standing rule 4). */

const APP = 'app/(app)'
const AUTHED = 'app/(app)/app/(authed)'
/* THE WALK HAS TO REACH `components/`, and the first writing of it did not — so the one control
   in the repository that ALREADY had a busy state, `account-menu.tsx`'s Sign out, was the one
   control this test could not see. Deleting its label and both aria attributes left the suite
   green (review, 2026-09-09), in the test whose whole subject is that the pattern was never
   lifted out of that file. The `submit.tsx` skip below is the tell: it names a path this walk
   could never have produced. */
const ROOTS = [APP, 'components']

/** Every `.tsx` under the app, so a new surface is audited without being listed. */
function tsxUnder(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) out.push(...tsxUnder(path))
    else if (entry.endsWith('.tsx')) out.push(path)
  }
  return out
}

/* ── FINDING 1: "there is no way the user know if something is happening in background."

   The split was exact and it is the whole diagnosis: a form in a CLIENT component reads its own
   `useActionState` pending and every one of them said something; a form in a SERVER component has
   no hook to read and every one of them said nothing — S2c's two buttons among them. So the rule
   is on the control, not on the file: a submit control must be one that carries a busy label. */
/* LOOKED FOR AT THE CONTROL, NOT ANYWHERE IN THE FILE. The first version of this test asked
   whether the source contained a pending-ish word at all, and `restore/page.tsx` — whose Sign out
   button had no busy state whatever — passed it on the word "deleting" in a sentence about
   account deletion, three hundred lines away. A check that reads the whole file cannot tell a
   busy control from a busy neighbour, and this one exists precisely because the neighbours were
   fine. So each control is read in its own window: from `type="submit"` to the end of the element
   it opens, which is where a swapped label lives. */
const WINDOW = 500
const SAYS_SOMETHING =
  /\b(pending|checking|sending|saving|renaming|removing|deleting|duplicating|revoking|restoring|signingOut|busy)\b/

test('every submit control says it is working', () => {
  const offenders: string[] = []
  for (const file of ROOTS.flatMap(tsxUnder)) {
    // `Submit` is the control this rule is about; its own `type="submit"` is the implementation.
    if (file.endsWith('components/kit/submit.tsx')) continue
    const source = readFileSync(file, 'utf8')
    const controls = [...source.matchAll(/type="submit"/g)].map((m) => m.index)
    for (const match of source.matchAll(/type="submit"/g)) {
      // AND THE WINDOW STOPS AT THE NEXT SUBMIT CONTROL, so a silent one cannot be credited with
      // its neighbour's label — which is the very thing "a busy control from a busy neighbour"
      // means where two of them sit close together (review, 2026-09-09).
      const next = controls.find((i) => i > match.index)
      const control = source.slice(match.index, Math.min(match.index + WINDOW, next ?? Infinity))
      if (SAYS_SOMETHING.test(control)) continue
      const line = source.slice(0, match.index).split('\n').length
      offenders.push(`${file}:${line}`)
    }
  }
  assert.deepEqual(
    offenders,
    [],
    'These files submit a form with the button unchanged — the owner\'s test of Story 3.4, ' +
      'finding 1. Use `Submit` from components/kit/submit.tsx (it takes a required `busy` label), ' +
      'or `useSubmitting()` where the control is not a Kit button:\n  ' +
      offenders.join('\n  '),
  )
})

test('the shared submit control refuses the second press and says why', () => {
  const source = readFileSync('components/kit/submit.tsx', 'utf8')
  // `aria-disabled`, never `disabled`: a disabled button loses focus to the body and stops being
  // announced, and this one is the thing the user is waiting on (greyed.ts takes the same line).
  assert.match(source, /aria-disabled=\{pending/, 'the busy control must stay in the tab order')
  assert.doesNotMatch(source, /\sdisabled=/, 'a `disabled` submit control drops out of the tab order')
  assert.match(source, /aria-busy=\{pending/, 'assistive tech is told WHY the press is refused')
  // React queues form actions, so without the released ref one double tap sends two — and a ref
  // left set makes the only control that can retry inert for good (review, 2026-09-06).
  assert.match(source, /if \(!pending\) inFlight\.current = false/, 'the in-flight ref must be released')
  assert.match(source, /busy: string/, '`busy` is required, so a control cannot ship without one')
  // THE LABEL SWAP MOVES NOTHING (the owner's ask of 2026-09-10): both labels are in the DOM in
  // one grid cell, so the control is already as wide as its busy word. `{pending ? busy : children}`
  // would satisfy every assertion above and bring the 41px jump back (review 7, 2026-09-10).
  assert.match(source, /<BusyLabel pending=\{pending\} busy=\{busy\}>/, '`Submit` must render both labels through `BusyLabel`')
  assert.match(source, /col-start-1 row-start-1/, '`BusyLabel` stacks both labels in ONE grid cell')
  // …and the one submit control that is not a `Submit` goes through the same cell.
  const keysForm = readFileSync('app/(app)/app/(authed)/sites/keys-content-form.tsx', 'utf8')
  assert.match(keysForm, /<BusyLabel /, 'the hand-written Save must use `BusyLabel` too')
})

/* ── FINDING 2: "I want the loading shimmer to match the cards they show."

   A `loading.tsx` covers every child segment that has none of its own, so one boundary at the top
   of `(authed)` drew the DASHBOARD's cards over Sites and over Account. The rule was already the
   project's — DESIGN.md § Loading, "skeletons matching the shape that is coming" — so what this
   asserts is the file, which is the part that was missing.

   AND WHERE THE FILE SITS, which is the half a first fix got wrong and the deployed-site harness
   caught. Giving `/sites` its own `loading.tsx` was not enough: `(authed)/loading.tsx` was still a
   boundary ABOVE it, so the streamed document of /sites carried the dashboard's project-card
   skeleton and then its own over the top. A skeleton scopes to exactly one route only when it
   sits in a segment with no child routes — hence `(dashboard)/` and `sites/(list)/`, two
   path-transparent route groups that changed no URL (the build's route table is identical). */

/** The routes deliberately without one, each with its reason, so it is a decision not an omission. */
const NO_SKELETON: Record<string, string> = {
  [join(APP, 'app', 'sign-in')]:
    'not a list of cards but ONE card the page draws whole, and nothing stands above it: since ' +
    'the route groups landed there is no loading.tsx anywhere on its path, so it inherits no ' +
    'shape at all — which is what this rule is about. R-98\'s words are "every route the user ' +
    'reaches", so it is recorded here rather than left outside the walk',
  [join(APP, 'app', 'restore')]:
    'the same, and it is reached only by the shell\'s own redirect for a pending account ' +
    '(`deletion-rule.ts`\'s RESTORE_PATH); one card, no list, and no boundary above it',
  [join(AUTHED, 'kit')]:
    'the internal component gallery, reachable only by typing the path — a skeleton of every ' +
    'control for a page that IS every control is work nobody asked for. It now inherits NOTHING ' +
    'rather than the dashboard\'s cards, which is the point of the route groups',
  [join(AUTHED, 'style-guide')]:
    'Story 4.4\'s internal fixture review, the kit\'s sibling and exempt for the kit\'s reason: nothing ' +
    'links to it, so it is reached only by typing the path — a document load with the browser\'s own ' +
    'progress on it, never a soft navigation that would show a route skeleton',
  [join(AUTHED, 'controls')]:
    'Story 4.5\'s internal controls review, the style guide\'s sibling and exempt for the kit\'s reason: ' +
    'nothing links to it, so it is reached only by typing the path — a document load with the ' +
    'browser\'s own progress on it, never a soft navigation that would show a route skeleton',
  [join(AUTHED, 'pilots')]:
    'Story 4.10\'s internal pilots review, `/controls`\' sibling and exempt for the kit\'s reason (R-98): nothing ' +
    'links to it, so it is reached only by typing the path — a document load with the browser\'s own progress on ' +
    'it, never a soft navigation that would show a route skeleton',
  [join(AUTHED, 'style-guide', 'variations')]:
    'the same page\'s variation sheet, reached only from a plain <a href> on the page above it — a ' +
    'document load, never a soft navigation',
  [join(AUTHED, 'sites', 'connect')]:
    'no soft navigation reaches it, so a route skeleton is never what the browser shows. The ' +
    '"Connect site" opener is an <a href> whose click JavaScript turns into the sheet, and the ' +
    'wizard\'s own ?step= links are plain anchors — every remaining way in (scripts off, a ' +
    'modified click, a typed URL) is a document load with the browser\'s own progress on it',
  [join(AUTHED, 'sites', 'keys')]:
    'Story 3.6, and NOTHING SOFT-NAVIGATES HERE. S11a\'s ⋯ "Manage API keys" is a PanelLink: its ' +
    'href is this route, so a typed URL, a modified click, a refresh, a shared link and a ' +
    'scripts-off browser all land here as document loads with the browser\'s own progress on ' +
    'them, and a plain click goes to /sites?manage=… instead — the window over the list, whose ' +
    'skeleton is keys-skeleton.tsx inside the list page\'s own <Suspense> (the owner\'s test of ' +
    '3.6, findings 2, 3 and 5: a popup that is a parameter on a route the URL never leaves)',
  [join(AUTHED, '[...unbuilt]')]:
    'Story 3.9\'s catch-all, and the ONE route whose skeleton would be a defect rather than an ' +
    'omission: a loading.tsx is a Suspense boundary, so Next commits the status line before the ' +
    'page runs and this route\'s notFound() would land inside an already-successful 200 (R-98\'s ' +
    'second effect, DW-67). There is also nothing to stream — it calls notFound() and nothing else',
  [join(AUTHED, 'sites', 'disconnect')]:
    'the same, one row down: S11a\'s ⋯ "Disconnect" is an <a href="/sites/disconnect?site=…"> whose ' +
    'click JavaScript turns into the card\'s <dialog>, and it is a PLAIN anchor and not a <Link>, so ' +
    'nothing soft-navigates here either. One card the page draws whole, reached only by a document ' +
    'load (scripts off, a modified click, a typed URL) with the browser\'s own progress on it',
  [join(APP, 'app', 'harness', 'editor')]:
    'Story 5.9\'s keyboard harness (R-146), and it is not a route the user reaches AT ALL: it answers notFound() ' +
    'unless INFLOZO_HARNESS=1, which only `tools/keyboard/run-keyboard-gate.sh` sets. A loading.tsx would also be ' +
    'the defect DW-67 names — a Suspense boundary commits the 200 before notFound() runs',
  [join(APP, 'app', 'harness', 'editor', '[template]')]:
    'Story 5.20: the same harness on another canvas, and the same reason — the editor is the harness layout\'s, so this ' +
    'page renders nothing, and it refuses a segment the scheme does not know with notFound(), which a boundary above ' +
    'it would turn into a committed 200',
  [join(APP, 'app', 'harness', 'error')]:
    'Story 5.24b (DW-91): the keyboard gate\'s page that throws on purpose, so the app\'s error boundary is drawn and ' +
    'its tab title read — no user reaches it, it answers notFound() unless INFLOZO_HARNESS=1, and a loading.tsx ' +
    'would commit the 200 before that notFound() ran (DW-67)',
  [join(APP, 'app', 'harness', 'connect')]:
    'Story 5.24e (DW-303): the keyboard gate\'s mount of the connect wizard\'s keys step, pressed under next dev\'s ' +
    'StrictMode — no user reaches it, it answers notFound() unless INFLOZO_HARNESS=1, and a loading.tsx would commit ' +
    'the 200 before that notFound() ran (DW-67)',
  [join(APP, 'app', 'harness', 'brand')]:
    'Story 6.6 (DW-70; review, 2026-10-05): the keyboard gate\'s mount of S2c\'s brand offer with stand-in rows, where ' +
    'the chooser\'s bound and floor are measured — no user reaches it, it answers notFound() unless INFLOZO_HARNESS=1, ' +
    'and a loading.tsx would commit the 200 before that notFound() ran (DW-67)',
  [join(APP, 'app', 'harness', 'keys')]:
    'Story 7.19: the keyboard gate\'s mount of S11e\'s Manage keys window with a stand-in site, where the Staff Access ' +
    'Token\'s refusals are read under its box — no user reaches it, it answers notFound() unless INFLOZO_HARNESS=1, and a ' +
    'loading.tsx would commit the 200 before that notFound() ran (DW-67)',
  [join(APP, 'app', 'harness', 'pilots')]:
    'Story 7.4 (DW-331): the keyboard gate\'s mount of the pilots review on the harness\'s canvas route — no user reaches ' +
    'it, it answers notFound() unless INFLOZO_HARNESS=1, and a loading.tsx would commit the 200 before that notFound() ' +
    'ran (DW-67)',
  [join(APP, 'app', 'harness', 'card')]:
    'Story 7.27c: the keyboard gate\'s mount of B14a\'s compat form on the real ProjectCard (no real compatibility fix exists ' +
    'to plant, R-304) — no user reaches it, it answers notFound() unless INFLOZO_HARNESS=1, and a loading.tsx would commit ' +
    'the 200 before that notFound() ran (DW-67)',
  [join(APP, 'app', 'harness', 'assets')]:
    'Story 8.1\'s Review: the keyboard gate\'s mount of the image library, where real images are made and sent on every push — ' +
    'no user reaches it, it answers notFound() unless INFLOZO_HARNESS=1, and a loading.tsx would commit the 200 before that ' +
    'notFound() ran (DW-67)',
  [join(AUTHED, 'projects', '[id]', '(editor)')]:
    'Story 5.1\'s editor, and a loading.tsx here would be a defect: both editor pages render nothing, and the ' +
    'editor\'s skeleton — its own shape, bar, both panels and the page card — is the Suspense fallback inside ' +
    '`projects/[id]/(editor)/layout.tsx`, BELOW `[id]/layout.tsx`\'s 404 guard. A loading.tsx is a boundary ABOVE ' +
    'the guard, so a stranger\'s project id would stream an editor skeleton under a committed 200 (R-98\'s second ' +
    'effect, DW-67). The `(editor)` group is Story 5.6\'s R-131: it changed no URL, and it is what lets ' +
    '`settings/` have a skeleton of its own without standing over the editor',
  [join(AUTHED, 'projects', '[id]', '(editor)', '[template]')]:
    'the same editor on another canvas, and the same reason — plus this segment\'s own layout 308s `home` and ' +
    '404s every segment that is not a canvas, which a boundary above it would turn into a 200',
}

test('a skeleton sits where it covers one route and no sibling', () => {
  const overreaching: string[] = []
  for (const file of tsxUnder(APP)) {
    if (!file.endsWith('/loading.tsx')) continue
    const dir = file.slice(0, -'/loading.tsx'.length)
    // Any page.tsx BELOW this directory is a route this boundary also stands over — which is how
    // /sites came to stream the dashboard's cards before its own.
    const below = tsxUnder(dir).filter((f) => f.endsWith('/page.tsx') && f.slice(0, -'/page.tsx'.length) !== dir)
    if (below.length) overreaching.push(`${file} also covers ${below.join(', ')}`)
  }
  assert.deepEqual(
    overreaching,
    [],
    'These skeletons stand over routes that are not their own, so those routes stream this shape ' +
      'before their own — the owner\'s test of Story 3.4, finding 2, and the half a first fix ' +
      'missed. Move the page and its loading.tsx into a route group (a parenthesised directory, ' +
      'which changes no URL) so the boundary has no children:\n  ' + overreaching.join('\n  '),
  )
})

test('every route the user reaches has a skeleton in its own shape', () => {
  const missing: string[] = []
  for (const file of tsxUnder(APP)) {
    if (!file.endsWith('/page.tsx')) continue
    const dir = file.slice(0, -'/page.tsx'.length)
    if (dir in NO_SKELETON) continue
    if (readdirSync(dir).includes('loading.tsx')) continue
    missing.push(dir)
  }
  assert.deepEqual(
    missing,
    [],
    'These routes have no loading.tsx of their own, so they inherit a parent\'s skeleton and draw ' +
      'the wrong shape — the owner\'s test of Story 3.4, finding 2. Add one matching the cards the ' +
      'route shows, or record the route in NO_SKELETON with its reason:\n  ' + missing.join('\n  '),
  )
})

/* ── AND THE HALF THIS AUDITOR COULD NOT SEE, found by the owner instead of by it (his test of
   Story 3.6, 2026-09-10, finding 2): "it takes some time and while it is still not open I can
   click the Menu link again. If I do so the popup open on a blank screen instead of the Sites
   screen."

   The submit test above walks `type="submit"`, so it audits every control that posts a FORM and
   no control that starts a NAVIGATION — and S11a's ⋯ "Manage API keys" was one of those: a bare
   `router.push` inside an `onClick`, with two server round trips behind it and nothing on screen
   through them. R-98 says "every control that starts work says so", and a navigation that has to
   read a credential row is work. `useTransition` is what such a control has in place of
   `useFormStatus`; `panel-link.tsx` is the one that has it.

   `router.replace` IS DELIBERATELY NOT AUDITED. The two in the tree are a search field clearing
   its own `?q=` and a dialog closing itself — neither starts work, and neither has anywhere to
   show a busy state if it did. */
test('every control that starts a navigation says it is working', () => {
  const offenders: string[] = []
  for (const file of ROOTS.flatMap(tsxUnder)) {
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/router\.push\(/g)) {
      // Read in the control's OWN window, as the submit rule is — the same reason: a file with a
      // busy neighbour is not a control that says anything.
      const control = source.slice(Math.max(0, match.index - WINDOW), match.index + WINDOW)
      if (/useTransition|isPending|\bpending\b/.test(control)) continue
      offenders.push(`${file}:${source.slice(0, match.index).split('\n').length}`)
    }
  }
  assert.deepEqual(
    offenders,
    [],
    'These controls start a navigation with nothing on screen to say so — the owner\'s test of ' +
      'Story 3.6, finding 2. Wrap the push in `useTransition` and swap the label while it is ' +
      'pending (`panel-link.tsx` is the pattern):\n  ' + offenders.join('\n  '),
  )
})

test('a skeleton draws the shape that is coming, never a spinner', () => {
  for (const file of tsxUnder(APP)) {
    if (!file.endsWith('/loading.tsx')) continue
    const source = readFileSync(file, 'utf8')
    // DESIGN.md § Loading is explicit: "Never a spinner."
    assert.doesNotMatch(source, /animate-spin|role="progressbar"|Spinner/, `${file}: DESIGN.md § Loading — never a spinner.`)
    // The skeleton is decoration, so it is hidden from the reader and replaced by one sentence.
    assert.match(source, /aria-hidden/, `${file}: the drawing is decoration and must be aria-hidden.`)
    assert.match(source, /sr-only/, `${file}: a reader gets one sentence in place of the drawing.`)
  }
})

/* ── STORY 7.16a (R-98): the Template menu's "Manage routes" row starts a navigation, so it says "Opening…" while it runs,
   and the page it opens has a skeleton of its own shape, standing over that route alone — the two halves of R-98 the
   walks above cover generally, held here by name because the spec names them. */
test('Story 7.16a: "Manage routes" says "Opening…" while its push runs, and routes/ has its own loading.tsx', () => {
  const switcher = readFileSync('components/editor/template-switcher.tsx', 'utf8')
  const row = switcher.slice(switcher.indexOf('data-manage-routes'), switcher.indexOf('data-manage-routes') + WINDOW * 2)
  assert.match(row, /setRouting\(true\)/, 'the press marks the row busy')
  assert.match(row, /router\.push\(`\$\{prefix\}\$\{routesPath\(projectId\)\}`\)/, 'and it pushes to the routes page')
  assert.match(row, /routing \? ROUTES_WORDS\.opening/, 'its line says "Opening…" while it runs')
  assert.match(row, /aria-busy=\{routing/, 'and it says so to a screen reader')
  assert.equal(readFileSync('lib/routes.ts', 'utf8').match(/opening: '([^']+)'/)?.[1], 'Opening…')
  const dir = join(AUTHED, 'projects', '[id]', 'routes')
  assert.ok(readdirSync(dir).includes('loading.tsx'), 'the routes page has its own skeleton')
  assert.ok(!readdirSync(dir).some((f) => statSync(join(dir, f)).isDirectory()), 'and no child route for it to stand over')
})

/* ── STORY 7.16b (R-98): the Template menu's "New template" starts a navigation to the routes page, so it says "Opening…"
   in its NAME (the row has no line under it) and goes busy while the push runs, and the routes page's own skeleton stands
   over it; Create from the sheet it opens says "Creating…", through the form and then through the push to the new canvas. */
test('Story 7.16b: "New template" says "Opening…" while its push runs, and Create from its sheet says "Creating…" until the canvas opens', () => {
  const switcher = readFileSync('components/editor/template-switcher.tsx', 'utf8')
  const row = switcher.slice(switcher.indexOf('data-new-template'), switcher.indexOf('data-new-template') + WINDOW * 2)
  assert.match(row, /setNaming\(true\)/, 'the press marks the row busy')
  assert.match(row, /start\(\(\) => router\.push\(`\$\{prefix\}\$\{newTemplatePath\(projectId\)\}`\)\)/, 'and it pushes to the routes page, in the transition')
  assert.match(row, /name=\{naming \? ROUTES_WORDS\.opening : ROUTES_GROUP\.newTemplate\}/, 'its name says "Opening…" while it runs')
  assert.match(row, /aria-busy=\{naming/, 'and it says so to a screen reader')
  assert.match(row, /aria-disabled=\{naming/, 'and it is not pressed twice')
  // the page it lands on has its own skeleton, so the shape that is coming shows first
  assert.ok(readdirSync(join(AUTHED, 'projects', '[id]', 'routes')).includes('loading.tsx'), 'the routes page has its own skeleton')
  // the sheet's Create: the form's own busy word, then — once the row is written — the same word while the canvas opens
  const manager = readFileSync(join(AUTHED, 'projects', '[id]', 'routes', 'routes-manager.tsx'), 'utf8')
  assert.match(manager, /const \[pending, startOpening\] = useTransition\(\)/)
  assert.match(manager, /if \(made !== null\) return openCanvas\(made\)/, 'Create from the entry opens the new canvas')
  assert.match(manager, /<Submit variant="primary" size=\{38\} busy=\{busy\} pending=\{pending\}>\{primary\}<\/Submit>/, 'and stays busy, saying "Creating…", while it does')
  // …which is the Kit's own busy state: the label, aria-busy and aria-disabled, and a second submit refused
  const kit = readFileSync('components/kit/submit.tsx', 'utf8')
  assert.match(kit, /const pending = submitting \|\| after/, 'the started work keeps the control busy')
  assert.match(kit, /if \(after\) return event\.preventDefault\(\)/, 'and refuses a second submit while it runs')
  assert.equal(readFileSync('lib/routes.ts', 'utf8').match(/creating: '([^']+)'/)?.[1], 'Creating…')
})

/* ── STORY 7.17 (R-98): B16's **Verify upload** is the Kit's `Submit` with its busy label, inside the form that calls
   `verifyRoutesAction` — so it reads "Verifying…" and is `aria-busy` and `aria-disabled` until the answer lands (the Kit's
   own attributes, asserted above). No new route: the form's action is the server action through `useActionState`. */
test('Story 7.17: B16\'s Verify upload says "Verifying…" through the Kit\'s Submit while its action runs', () => {
  const card = readFileSync('components/routes-fallback.tsx', 'utf8')
  assert.match(card, /useActionState<VerifyOutcome \| null, FormData>\(verifyRoutesAction, null\)/, 'the action, through the form\'s own state')
  assert.match(card, /<form action=\{verify\}>\s*<input type="hidden" name="site_id" value=\{siteId\} \/>\s*<Submit variant="primary" size=\{36\} busy=\{W\.verifying\}>\{W\.verify\}<\/Submit>/, 'the Kit\'s Submit, in the form, with its busy label')
  assert.equal(readFileSync('lib/routes-upload.ts', 'utf8').match(/verifying: '([^']+)'/)?.[1], 'Verifying…')
  // and the Kit's Submit is what makes it busy and refuses the second press (the shared control's own test, above)
  const kit = readFileSync('components/kit/submit.tsx', 'utf8')
  assert.match(kit, /aria-busy=\{pending \|\| undefined\}/)
  assert.match(kit, /aria-disabled=\{pending \|\| undefined\}/)
})

/* ── STORY 7.18a (R-98): every control the deploy wizard puts in flight says so in its present tense — Ship it on the bar
   ("Opening…", while D8g's landed take-over reloads), Run checks ("Starting…"), Cancel ("Cancelling…"), Ship it in Pre-flight
   ("Shipping…"), Re-activate ("Activating…") and D8g's "Take over and ship" ("Taking over…", `LockTakeover`'s own) — each
   through `BusyLabel`, `aria-busy` and `aria-disabled`, never `disabled`. The wizard is a modal with no route, so it has no
   loading.tsx to own. */
test('Story 7.18a: Ship it, Run checks, Cancel, Ship it and Re-activate say they are working, and D8g\'s take-over does too — and Story 7.19\'s Add token and Continue', () => {
  const wizard = readFileSync('components/editor/deploy-wizard.tsx', 'utf8')
  assert.match(wizard, /<BusyLabel pending=\{busy\} busy=\{W\.opening\}>/, 'the bar\'s Ship it')
  for (const [pressed, words] of [['start', 'starting'], ['cancel', 'cancelling'], ['ship', 'shipping'], ['activate', 'activating']]) {
    assert.match(wizard, new RegExp(`<BusyLabel pending=\\{pressed === '${pressed}'\\} busy=\\{W\\.${words}\\}>`), `${words}: its label swaps`)
    assert.match(wizard, new RegExp(`aria-busy=\\{pressed === '${pressed}' \\|\\| undefined\\}|'aria-busy': [^\\n]*pressed === '${pressed}'`), `${words}: aria-busy`)
  }
  // Story 7.19 (R-98): D1b's Add token says "Adding…" while Ghost is asked, then "Starting…" as the checks start; D1c's Continue
  // says "Starting…" — each through BusyLabel with aria-busy and aria-disabled
  const add = wizard.slice(wizard.indexOf('id="deploy-add-token"'), wizard.indexOf('id="deploy-not-now"'))
  assert.match(add, /aria-disabled=\{adding \|\| pressed === 'start' \|\| undefined\}/)
  assert.match(add, /aria-busy=\{adding \|\| pressed === 'start' \|\| undefined\}/)
  assert.match(add, /<BusyLabel pending=\{adding \|\| pressed === 'start'\} busy=\{adding \? SN\.adding : W\.starting\}>\{SN\.add\}<\/BusyLabel>/, 'Add token: its label swaps')
  const go = wizard.slice(wizard.indexOf('id="deploy-continue"'), wizard.indexOf('</Button>', wizard.indexOf('id="deploy-continue"')))
  assert.match(go, /aria-busy=\{pressed === 'start' \|\| undefined\}/)
  assert.match(go, /aria-disabled=\{pressed === 'start' \|\| undefined\}/)
  assert.match(go, /<BusyLabel pending=\{pressed === 'start'\} busy=\{W\.starting\}>/, 'Continue: its label swaps')
  assert.match(readFileSync('lib/deploy.ts', 'utf8'), /adding: KEYS\.staff\.addBusy,/, 'the Safety net\'s busy words are Manage keys\' own')
  assert.doesNotMatch(wizard, /\sdisabled(?=[\s=}>/])/, 'never `disabled` — a busy control stays in the Tab order')
  const button = readFileSync('components/kit/button.tsx', 'utf8')
  const split = button.slice(button.indexOf('export function SplitButton'), button.indexOf('export function AddButton'))
  assert.match(split, /aria-disabled=\{busy \|\| undefined\}/)
  assert.match(split, /aria-busy=\{busy \|\| undefined\}/)
  assert.match(split, /busy \? undefined : onPress\(\)/, 'a busy Ship it refuses the second press')
  const editor = readFileSync(join(AUTHED, 'projects', '[id]', '(editor)', 'editor.tsx'), 'utf8')
  assert.match(editor, /<LockTakeover\s+dialog=\{shipTakeover\}[\s\S]*?taking=\{lock\.taking\}/, 'D8g is B5c\'s component, busy while the take-over runs')
  assert.match(readFileSync('components/editor/lock-takeover.tsx', 'utf8'), /confirmBusy = LOCK_COPY\.takingOver/)
  const words = readFileSync('lib/deploy.ts', 'utf8')
  for (const [key, said] of [['opening', 'Opening…'], ['starting', 'Starting…'], ['cancelling', 'Cancelling…'], ['shipping', 'Shipping…'], ['activating', 'Activating…']]) {
    assert.match(words, new RegExp(`${key}: '${said}'`), `${key} is "${said}"`)
  }
})


test('Story 7.20a (R-98): the Backup step\'s two Downloads say "Preparing…", its Run checks "Starting…", and B12b\'s Deploy without a snapshot "Starting…"; B12b\'s Add token stays put while another press is out', () => {
  const wizard = readFileSync('components/editor/deploy-wizard.tsx', 'utf8')
  const section = (id: string) => wizard.slice(wizard.indexOf(id), wizard.indexOf('</Button>', wizard.indexOf(id)))
  const download = section('id={`deploy-download-${which}`}')
  assert.match(download, /aria-busy=\{fetching === which \|\| undefined\}/)
  assert.match(download, /aria-disabled=\{fetching !== null \|\| undefined\}/)
  assert.match(download, /<BusyLabel pending=\{fetching === which\} busy=\{BW\.preparing\}>/, 'Download: its label swaps')
  assert.equal(readFileSync('lib/deploy.ts', 'utf8').includes("preparing: 'Preparing…',"), true)
  const run = section('id="deploy-backup-run"')
  assert.match(run, /'aria-busy': pressed === 'start' \|\| undefined/)
  assert.match(run, /<BusyLabel pending=\{pressed === 'start'\} busy=\{BW\.starting\}>/, 'Run checks: its label swaps')
  const without = section('id="deploy-without"')
  assert.match(without, /aria-busy=\{pressed === 'without' \|\| undefined\}/)
  assert.match(without, /<BusyLabel pending=\{pressed === 'without'\} busy=\{W\.starting\}>\{SNAP\.without\}<\/BusyLabel>/)
  assert.match(section('id="deploy-b12-token"'), /aria-disabled=\{pressed !== null \|\| undefined\}/)
  // …and the re-ship a kept token starts from B12b is its own work: "Starting…" until the row moves (the review, 2026-10-26)
  assert.match(section('id="deploy-b12-token"'), /aria-busy=\{pressed === 'ship' \|\| undefined\}/)
  assert.match(section('id="deploy-b12-token"'), /<BusyLabel pending=\{pressed === 'ship'\} busy=\{W\.starting\}>\{SNAP\.addToken\}<\/BusyLabel>/)
  const cancel = section('id="deploy-b12-cancel"')
  assert.match(cancel, /<BusyLabel pending=\{pressed === 'cancel'\} busy=\{W\.cancelling\}>/)
})

test('Story 7.22 (R-98): the History drawer\'s pin says "Pinning v3…" or "Unpinning v3…" with aria-busy while its request is out, every pin aria-disabled meanwhile — never `disabled` — and its loading rows are the compact row\'s own shape, never a spinner', () => {
  const drawer = readFileSync('components/editor/deploy-history.tsx', 'utf8')
  const pin = drawer.slice(drawer.indexOf('data-history-pin={r.id}'), drawer.indexOf('</button>', drawer.indexOf('data-history-pin={r.id}')))
  assert.match(pin, /aria-label=\{`\$\{out \? \(r\.pinned \? HW\.unpinning\(r\.n\) : HW\.pinning\(r\.n\)\) : HW\.pin\(r\.n\)\}/, 'the pin\'s label swaps to the present tense')
  assert.match(pin, /aria-busy=\{out \|\| undefined\}/)
  // Story 7.23a: …and while a put-back is out
  assert.match(pin, /aria-disabled=\{busy !== null \|\| acting !== null \|\| undefined\}/, 'every pin waits while one is out')
  assert.match(pin, /aria-pressed=\{r\.pinned\}/, 'a toggle')
  assert.match(drawer, /if \(busy !== null \|\| acting !== null\) return/, 'a press while one is out does nothing')
  assert.doesNotMatch(drawer, /\sdisabled(?=[\s=}>/])/, 'never `disabled` — a busy control stays in the Tab order')
  const loading = drawer.slice(drawer.indexOf('data-history-loading'), drawer.indexOf('</ol>', drawer.indexOf('data-history-loading')))
  assert.match(loading, /aria-busy="true"/)
  assert.match(loading, /size-7 rounded-sm bg-paper-sunk/, 'the pin\'s own place in the row that is coming')
  assert.doesNotMatch(drawer.replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, ' '), /animate-spin|spinner/i, 'no spinner in the code (the comments may say so)')
  const words = readFileSync('lib/retention.ts', 'utf8')
  assert.match(words, /pinning: \(n: number\) => `Pinning \$\{versionLabel\(n\)\}…`/)
  assert.match(words, /unpinning: \(n: number\) => `Unpinning \$\{versionLabel\(n\)\}…`/)
})

test('Story 7.23a (R-98): the confirm\'s Roll back says "Rolling back…" and the row\'s Re-activate "Activating…", each with aria-busy and aria-disabled — never `disabled`; while the request is out Cancel and Esc do nothing ("Once it starts, it finishes") and the confirm and the drawer carry `data-unstoppable`, so R-192\'s lost-lock sweep passes them by', () => {
  const drawer = readFileSync('components/editor/deploy-history.tsx', 'utf8')
  const go = drawer.slice(drawer.indexOf('id="history-confirm-go"'), drawer.indexOf('</Button>', drawer.indexOf('id="history-confirm-go"')))
  assert.match(go, /aria-busy=\{acting === asking\.id \|\| undefined\}/)
  // RE-EXPECTED by R-291: it also waits while the check before it reads — and the press then does nothing
  assert.match(go, /aria-disabled=\{acting !== null \|\| reading \|\| undefined\}/)
  assert.match(go, /onClick=\{\(\) => \(reading \? undefined : void putBack\(asking\)\)\}/)
  assert.match(go, /<BusyLabel pending=\{acting === asking\.id\} busy=\{HW\.rollingBack\}>/)
  const reactivate = drawer.slice(drawer.indexOf("if (r.action === 'reactivate') {"), drawer.indexOf('</Button>', drawer.indexOf("if (r.action === 'reactivate') {")))
  assert.match(reactivate, /aria-busy=\{out \|\| undefined\}/)
  assert.match(reactivate, /aria-disabled=\{waiting\}/)
  assert.match(reactivate, /<BusyLabel pending=\{out\} busy=\{HW\.activating\}>/)
  assert.match(drawer, /if \(acting !== null \|\| busy !== null\) return/, 'a second press while one is out does nothing')
  // Cancel and Esc wait while the request is out — the keydown is refused too, or a second Esc would close it anyway
  const confirm = drawer.slice(drawer.indexOf('data-history-confirm\n'), drawer.indexOf('className="m-auto w-[410px]'))
  assert.match(confirm, /data-unstoppable=\{acting !== null \|\| undefined\}/)
  assert.match(confirm, /if \(event\.key !== 'Escape'\) return\s+event\.stopPropagation\(\)\s+if \(acting !== null\) event\.preventDefault\(\)/)
  assert.match(confirm, /onCancel=\{\(event\) => \{\s+event\.stopPropagation\(\)\s+if \(acting !== null\) event\.preventDefault\(\)/)
  assert.match(drawer, /const cancelConfirm = \(\) => \{\s+if \(acting !== null\) return/)
  assert.match(drawer, /data-deploy-history\s+\/\/[^\n]*\n\s+data-unstoppable=\{acting !== null \|\| undefined\}/, 'the drawer stays too')
  // …and the sweep they are exempt from
  const editor = readFileSync('app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx', 'utf8')
  assert.match(editor, /dialog\[open\]:not\(\[data-shortcuts-sheet\]\):not\(\[data-unstoppable\]\)/)
  const words = readFileSync('lib/retention.ts', 'utf8')
  assert.match(words, /rollingBack: 'Rolling back…'/)
  assert.match(words, /activating: DEPLOY_WORDS\.activating/)
})

test('Story 7.23b (R-98): Restore original says "Restoring…" with aria-busy and aria-disabled while it is out — never `disabled` — and every action and pin waits for it (7.23a\'s `acting`), so the drawer carries `data-unstoppable` and its Esc, ✕ and backdrop wait', () => {
  const drawer = readFileSync('components/editor/deploy-history.tsx', 'utf8')
  const restore = drawer.slice(drawer.indexOf('id="history-restore"'), drawer.indexOf('</Button>', drawer.indexOf('id="history-restore"')))
  assert.match(restore, /aria-busy=\{out \|\| undefined\}/)
  assert.match(restore, /aria-disabled=\{acting !== null \|\| busy !== null \|\| undefined\}/)
  assert.match(restore, /<BusyLabel pending=\{out\} busy=\{HW\.restoring\}>\{HW\.restore\}<\/BusyLabel>/)
  const row = drawer.slice(drawer.indexOf('const originalRow = (o: OriginalTheme) => {'), drawer.indexOf('id="history-restore"'))
  assert.match(row, /const out = acting === o\.id/, 'its press is `acting`, so every action, pin, Esc, ✕ and the backdrop wait')
  const press = drawer.slice(drawer.indexOf('const restoreBack = async'), drawer.indexOf('const toggle = async'))
  assert.match(press, /if \(acting !== null \|\| busy !== null\) return\s+setNote\(null\)\s+setActing\(original\.id\)/)
  assert.match(drawer, /const close = \(\) => \{\s+if \(acting === null\) dialog\.current\?\.close\(\)/, '✕ waits')
  assert.doesNotMatch(drawer, /\sdisabled(?=[\s=}>/])/)
  assert.match(readFileSync('lib/retention.ts', 'utf8'), /restoring: 'Restoring…'/)
})

test('Story 7.23b (DW-391, R-98): a signed Download says "Preparing…" with aria-busy and aria-disabled while its fetch is out — never `disabled` — and a second press does nothing; the Backup step\'s Theme Download keeps its own "Preparing…" through the follow', () => {
  const wizard = readFileSync('components/editor/deploy-wizard.tsx', 'utf8')
  // Story 7.26 (DW-405): moved to its own file, so the Sites page imports no wizard
  const signed = readFileSync('components/signed-download.tsx', 'utf8')
  assert.match(signed, /aria-busy=\{out \|\| undefined\}/)
  assert.match(signed, /aria-disabled=\{out \|\| undefined\}/)
  assert.match(signed, /if \(out\) return\s+setOut\(true\)/)
  assert.match(signed, /<BusyLabel pending=\{out\} busy=\{SIGNED_WORDS\.preparing\}>/)
  assert.doesNotMatch(signed, /\sdisabled(?=[\s=}>/])/)
  const fetchRow = wizard.slice(wizard.indexOf('const fetchRow = async'), wizard.indexOf('setFetching(null)', wizard.indexOf('const fetchRow = async')))
  assert.match(fetchRow, /await followSigned\(/, 'the follow happens while `fetching` still says "Preparing…"')
  assert.match(readFileSync('lib/signed-download.ts', 'utf8'), /preparing: BACKUP_WORDS\.preparing/)
})

test('R-291 (R-98): the check before a Roll back says its work — D3\'s running row, "Comparing with your live theme…", while it reads, never a spinner — and it is the check that is busy: the confirm\'s Roll back waits `aria-disabled` (never `disabled`), its label unchanged, while Cancel and Esc still close the confirm (a read is cancellable)', () => {
  const drawer = readFileSync('components/editor/deploy-history.tsx', 'utf8')
  const region = drawer.slice(drawer.indexOf('role="status" data-history-check'), drawer.indexOf('{asking.drops === null'))
  assert.match(region, /checked\.kind === 'reading' \? \(\s+<StageRow tone="running" label=\{DW\.reading\} \/>/, 'D3\'s running row says the read')
  assert.match(drawer, /const reading = checked\?\.kind === 'reading'/)
  const cancel = drawer.slice(drawer.indexOf('const cancelConfirm = () => {'), drawer.indexOf('}', drawer.indexOf('const cancelConfirm = () => {')))
  assert.doesNotMatch(cancel, /reading/, 'Cancel never waits for the check')
  const confirm = drawer.slice(drawer.indexOf('data-history-confirm\n'), drawer.indexOf('className="m-auto'))
  assert.doesNotMatch(confirm, /reading/, 'nor Esc, nor the backdrop')
  const words = readFileSync('lib/drift.ts', 'utf8')
  assert.match(words, /reading: 'Comparing with your live theme…'/)
})

test('Story 7.26 (R-98): D8g in export words is B5c\'s component, busy while the take-over runs; the export window\'s Download again is the one signed Download (busy "Preparing…"), the Sites page\'s original-theme Download is too, and the window starts on its own — no press of its own to be busy', () => {
  const editor = readFileSync(join(AUTHED, 'projects', '[id]', '(editor)', 'editor.tsx'), 'utf8')
  assert.match(editor, /<LockTakeover\s+dialog=\{exportTakeover\}[\s\S]*?confirm=\{LOCK_COPY\.exportConfirm\}\s+taking=\{lock\.taking\}\s+onConfirm=\{takeOverToExport\}/, 'D8g\'s export confirm says "Taking over…" while it runs')
  // the take-over's landed reload keeps Ship it busy ("Opening…"), as Take over and ship does
  assert.match(editor, /const takeOverToExport = \(\) =>\s+void takeOver\(exportTakeover, \(\) => \{\s+setShipOpening\(true\)/)
  const dialog = readFileSync('components/editor/export-dialog.tsx', 'utf8')
  assert.match(dialog, /<SignedDownload\s+id="export-download"[\s\S]*?label=\{E\.again\}/, 'Download again is the signed Download, whose busy label is its own')
  assert.doesNotMatch(dialog, /\sdisabled(?=[\s=}>/])/)
  const sites = readFileSync(join(AUTHED, 'sites', '(list)', 'page.tsx'), 'utf8')
  assert.match(sites, /<SignedDownload\s+id=\{`\$\{SECTION_ID\}-\$\{row\.id\}-download`\}[\s\S]*?size=\{32\}/, 'the original theme\'s Download says "Preparing…" too')
  const signed = readFileSync('components/signed-download.tsx', 'utf8')
  assert.match(signed, /size\?: 40 \| 32 \| 28/)
})
