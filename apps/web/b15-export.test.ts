// Story 7.26 (DW-60) — B15's control row as the frame draws it (`B Missing Surfaces.dc.html:1219-1225`): the frame's Export theme zip,
// reading Download theme (R-297, one name), for the project that links the site — a link to its editor with the download asked, none
// when no project links it (one project per site, R-299) and hidden on a phone (R-298) — Re-check plan, and a greyed Ship it with its
// reason under it (P0-0). The rule is `lib/probe-rule.ts`' `exportDoor`; the card is a server render with server actions
// (`site-notices.tsx`), so its wiring is read from its source, `deploy.test.ts`' way.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { greyedProps, reason } from './components/kit/greyed.ts'
import { DEPLOY_WORDS, EXPORT_WORDS } from './lib/deploy.ts'
import { exportAsk, exportDoor, PREVIEW_COPY } from './lib/probe-rule.ts'

const A = { id: '00000000-0000-4000-8000-0000000000a1' }
const NOTICES = readFileSync('app/(app)/app/(authed)/sites/site-notices.tsx', 'utf8')
const SITES = readFileSync('app/(app)/app/(authed)/sites/(list)/page.tsx', 'utf8')

test('the door: no project → no control; the one project → its editor with the download asked', () => {
  assert.equal(exportDoor(undefined), null)
  assert.deepEqual(exportDoor(A), { href: `/projects/${A.id}?export=1` })
  assert.equal(exportAsk(A.id), `/projects/${A.id}?export=1`)
})

test('the card draws the door: an ink-primary link in the ▾ row\'s own words (R-297), hidden on a phone (R-298), before Re-check plan; no several-projects menu (R-299)', () => {
  const row = NOTICES.slice(NOTICES.indexOf('const door = exportDoor(project)'), NOTICES.indexOf('{recheckFailed ? ('))
  assert.match(row, /\{door === null \? null : \(\s+<a id=\{`export-zip-\$\{siteId\}`\} href=\{door\.href\} className=\{`\$\{buttonClasses\('primary', 36\)\} phone:hidden`\}>\s+\{EXPORT_WORDS\.row\}/)
  assert.equal(EXPORT_WORDS.row, 'Download theme')
  assert.ok(row.indexOf('EXPORT_WORDS.row') < row.indexOf('PREVIEW_COPY.recheck'))
  assert.doesNotMatch(NOTICES, /ExportMenu|export-menu/)
  assert.equal(existsSync('app/(app)/app/(authed)/sites/export-menu.tsx'), false, 'R-299: the menu is gone')
  // the Sites page hands each card the one project that links it, its tally unchanged
  assert.match(SITES, /supabase\.from\('projects'\)\.select\('id, linked_site_id'\)/)
  assert.match(SITES, /const linked = projectCounts\(projects \?\? \[\]\)/)
  // (Story 7.30 hands it the site's template checklist too)
  assert.match(SITES, /<SiteNotices site=\{site\} recheckFailed=\{recheckedId === site\.id\} project=\{linking\.get\(site\.id\)\} binding=\{bindings\.get\(site\.id\)\} \/>/)
})

test('the greyed Ship it: P0-0\'s attributes and its reason id, the sentence under it, the button\'s own word — focusable, never `disabled`', () => {
  const row = NOTICES.slice(NOTICES.indexOf('const door = exportDoor(project)'), NOTICES.indexOf('{recheckFailed ? ('))
  assert.match(row, /const ship = `ship-blocked-\$\{siteId\}`/)
  assert.match(row, /const blocked = \{ reason: PREVIEW_COPY\.shipBlocked \}/)
  assert.match(row, /<button type="button" id=\{ship\} \{\.\.\.greyedProps\(ship, blocked\)\}/)
  assert.match(row, /\{DEPLOY_WORDS\.ship\}/)
  assert.match(row, /\{reason\(ship, blocked\)\}/)
  assert.doesNotMatch(row, /\sdisabled(?=[\s=}>/])/)
  // what those two calls draw: the reason addressed by the button
  const id = 'ship-blocked-x'
  assert.equal(greyedProps(id, { reason: PREVIEW_COPY.shipBlocked })['aria-describedby'], `${id}-reason`)
  assert.equal(renderToStaticMarkup(reason(id, { reason: PREVIEW_COPY.shipBlocked })), `<p id="${id}-reason" class="text-[11.5px] leading-[1.5] text-ink-soft">This site&#x27;s plan doesn&#x27;t accept custom themes, so Inflozo can&#x27;t ship to it.</p>`)
  assert.equal(DEPLOY_WORDS.ship, 'Ship it')
})
