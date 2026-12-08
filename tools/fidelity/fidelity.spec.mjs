// Story 7.34 — THE CANVAS AGAINST A REAL GHOST (NFR-6(c3), PRD §4). One theme per design is uploaded to T1; each of the design's
// pages is photographed there and on the editor's canvas, drawn from T1's own content; the two are compared at the render matrix's
// 1%, in its image. One sheet: a line per design, under its category — what each category's owner gate reads. The rules are
// docs/render-matrix.md's § The canvas against a real Ghost. Run it through `pnpm fidelity` (run-fidelity.sh).
//
// THE CONTROL RUNS FIRST: a change planted on the first live page must fail the comparison, or the run is void. And every live page
// proves it is this run's: its stylesheet is the uploaded one byte for byte, and its sections are the canvas's, in order. And a design
// drawn on none of its pages is a FAIL: two pages without it are alike.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test } from '@playwright/test'
import { REPO } from '../matrix/cases.mjs'
import { serve } from '../matrix/serve.mjs'
import { asked, casesOf, COLLECTION, fingerprint, perPageFor, standing, tonight } from './cases.mjs'
import { docsOf, drawn, readsOf } from './draw.mjs'
import { door, InUse, keys, THEME } from './t1.mjs'

const pilots = await import(join(REPO, 'tools/pilot-theme.mjs'))
const { copiesOf, CUSTOM, fieldsIn, filled, LISTED_BY, projectOf, rowsFor } = await import(join(REPO, 'tools/synthetic-project.mjs'))
const lib = await import(join(REPO, 'packages/library/src/index.ts'))
const { isFeed } = await import(join(REPO, 'packages/section-runtime/src/index.ts'))
const { listsOf, parseRoutesConfig, routeListsOf, routesYaml } = await import(join(REPO, 'packages/section-runtime/src/routes.ts'))
const { zipTheme } = await import(join(REPO, 'apps/web/server/deploy/zip.ts'))

const MINUTES = Number(process.env.FIDELITY_MINUTES || 45)
const ARGS = (process.env.FIDELITY_ARGS ?? '').split(/\s+/).filter(Boolean)
const HEIGHT = 900

/** THE EXCLUSIONS, one closed list, hidden on both sides: what Ghost's own scripts draw, its comments, the post or page body, and the
 *  canvas's stand-ins for the first two. Anything more is the owner's to add. */
const EXCLUDED = ['#announcement-bar-root', '#ghost-portal-root', '#sodo-search-root', '#ghost-comments-root', '.gh-content', '[data-ghost-surface]']

const folders = (base) => readdirSync(base, { withFileTypes: true }).filter((c) => c.isDirectory()).flatMap((c) =>
  readdirSync(join(base, c.name)).filter((n) => /^\d+$/.test(n)).map((n) => `${c.name}/${n}`))
/** An error for the sheet, which is public on GitHub: Playwright's call log holds a request's cookies. */
const why = (e) => e.message.replace(/\u001b\[[0-9;]*m/g, '').split(/call log:/i)[0].trim()
const filesIn = (dir) => Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f))]))

test('the canvas against T1', async ({ browser }, info) => {
  test.setTimeout((MINUTES + 10) * 60_000)
  const deadline = Date.now() + MINUTES * 60_000
  const sheet = []
  const say = (line) => { sheet.push(line); console.log(line) }
  const failed = []

  const refused = {}
  const library = pilots.library(refused)
  const fixtures = folders(pilots.FIXTURES)
  const ids = library.ids.toSorted((a, b) => lib.byCategory(a.split('/')[0], b.split('/')[0]) || Number(a.split('/')[1]) - Number(b.split('/')[1]))
  const want = asked(ARGS, ids, fixtures)
  const own = new Map((want.fixtures ?? []).map((id) => [id, id === pilots.FIXTURE_PICTURE ? pilots.withFixture(library)(id) : pilots.entry(id, pilots.FIXTURES)]))
  const find = Object.assign((id) => own.get(id) ?? library(id), { ids: [...ids, ...own.keys()] })

  let t1
  let server
  let subject = []
  try {
    if (want.unknown) throw new Error(`no design or category is named ${want.unknown.join(', ')} in packages/library/designs/`)
    if (ids.length === 0) throw new Error('packages/library/designs/ holds no design, so this lane would prove nothing')
    const batch = want.tonight ? tonight(ids.filter((id) => find(id)).map(find), new Date()) : ids
    subject = [...want.ids.filter((id) => batch.includes(id) || refused[id] !== undefined), ...own.keys()]
      .filter((id) => !want.routes || refused[id] !== undefined || find(id).compileTarget.includes(lib.ROUTE_TEMPLATE_TARGET))
    if (subject.length === 0) throw new Error(`no design named ${want.routes ? 'has a Routes Manager page' : 'is tonight’s'}, so nothing was compared`)

    const key = keys(want.routes)
    t1 = door(key)
    const resting = await t1.begin()
    say(`The canvas against a real Ghost — ${new URL(key.url).host}, wearing ${resting} · ${subject.length} design${subject.length === 1 ? '' : 's'}${want.tonight ? ', tonight’s' : ''}${want.routes ? ', under a collection' : ''}`)

    // ── what T1 holds ────────────────────────────────────────────────────────────────────────────────────────
    const first = async (resource, q) => {
      const x = (await t1.content(`${resource}/?${q}&limit=1`))[resource][0]
      if (x?.codeinjection_head || x?.codeinjection_foot) throw new Error(`T1 holds code injection on ${x.url}, which no theme draws, so nothing was compared`)
      return x && { slug: x.slug, path: new URL(x.url).pathname, posts: x.count?.posts }
    }
    const busiest = 'include=count.posts&filter=visibility:public&order=count.posts%20desc'
    const found = {
      posts: (await t1.content('posts/?limit=1&fields=id')).meta.pagination.total,
      tag: await first('tags', busiest), author: await first('authors', busiest.replace('&filter=visibility:public', '')),
      post: await first('posts', 'filter=visibility:public'), page: await first('pages', 'filter=visibility:public'),
    }
    const perPage = perPageFor(found)
    const approved = JSON.parse(readFileSync(join(dirname(info.file), 'approved.json'), 'utf8'))

    let routing = { yaml: null, lists: undefined, listed: undefined }
    if (want.routes) {
      const parsed = parseRoutesConfig({ collections: [{ path: COLLECTION, filter: { match: 'all', conditions: [{ field: 'tag', op: 'any', values: [found.tag.slug] }] }, template: CUSTOM, limit: perPage }], routes: [], taxonomies: { tag: 'tag', author: 'author' } })
      if (!parsed.ok) throw new Error(`routes.ts refuses the lane's own collection: ${JSON.stringify(parsed)}`)
      const listed = listsOf(parsed.config)
      routing = { yaml: routesYaml(parsed.config), listed, lists: routeListsOf(parsed.config, listed, new Date().toISOString()) }
    }

    // ── the two photographs ──────────────────────────────────────────────────────────────────────────────────
    server = await serve()
    const roots = find.ids.map((id) => lib.rootClassOf(find(id)?.html ?? '')).filter(Boolean).map((r) => `.${r}`).join(',')
    const opened = (c) => browser.newContext({ viewport: { width: c.viewport.width, height: HEIGHT }, colorScheme: c.mode })
    const webp = await (async () => {
      const page = await browser.newPage()
      const data = await page.evaluate(() => {
        const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 800 })
        const g = c.getContext('2d')
        const fill = g.createLinearGradient(0, 0, 1200, 800)
        fill.addColorStop(0, '#264653'); fill.addColorStop(1, '#e9c46a')
        g.fillStyle = fill; g.fillRect(0, 0, 1200, 800)
        return c.toDataURL('image/webp').split(',')[1]
      })
      await page.close()
      return Buffer.from(data, 'base64')
    })()
    /** The page at rest, its sections in order and its photograph, the same way on both sides. */
    const taken = async (page, root) => {
      await page.addStyleTag({ content: `${EXCLUDED.join(',')}{display:none!important}` })
      await page.evaluate(async () => {
        for (const img of document.images) img.loading = 'eager'
        const ready = document.fonts.ready.then(() => Promise.all([...document.images].map((img) => img.decode().catch(() => {}))))
        await Promise.race([ready, new Promise((r) => setTimeout(r, 60_000))])
      })
      const sections = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((el) => el.classList[0]), roots)
      // as tall as what is drawn, never the window: blank below a short page would thin the 1%, and hide a change of size. What is
      // invisible is not drawn: on T1, Stripe's script (Ghost loads it) leaves a transparent one-pixel frame under the page
      const clip = await page.evaluate(() => {
        const drawn = [...document.body.querySelectorAll('*')].filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        return { x: 0, y: 0, width: document.documentElement.scrollWidth, height: Math.max(1, Math.ceil(Math.max(0, ...drawn.map((el) => el.getBoundingClientRect().bottom)))) }
      })
      // …and the design's own section alone, where the page holds more: a header is a few rows of a long page, and 1% of the page
      // is most of it
      const own = await page.evaluate((sel) => {
        const at = [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect()).filter((r) => r.height > 0)
        if (at.length === 0) return null
        const top = Math.floor(Math.min(...at.map((r) => r.top)) + scrollY)
        return { x: 0, y: top, width: document.documentElement.scrollWidth, height: Math.ceil(Math.max(...at.map((r) => r.bottom)) + scrollY) - top }
      }, root)
      // what the exclusions hide INSIDE it, which the sheet says: a post body's design is mostly that
      const hidden = await page.evaluate(([sel, list]) => list.filter((x) => document.querySelector(`${sel} ${x}`)), [root, EXCLUDED])
      const shot = (c) => page.screenshot({ fullPage: true, clip: c, animations: 'disabled', caret: 'hide', scale: 'css' })
      return { sections, hidden, stands: own !== null, png: await shot(clip), own: own === null || own.height >= clip.height ? null : await shot(own) }
    }
    const onGhost = async (c, theme, root, plant) => {
      const context = await opened(c)
      try {
        const page = await context.newPage()
        // a sign-in address opens once, so one is asked for per photograph; a failure must not print it
        if (c.member !== 'anonymous') await page.goto(await t1.signIn(c.member)).catch((e) => { throw new Error(/https?:/.test(e.message) ? `T1 did not sign the ${c.member} member in` : e.message) })
        if (c.member !== 'anonymous') {
          // …and Ghost itself says who it is: one word in a menu can be less than the 1%
          const who = await context.request.get(`${key.url}/members/api/member/`)
          if (who.status() !== 200 || !t1.isProbe(c.member, await who.json())) throw new Error(`T1 did not sign the ${c.member} member in`)
        }
        const answer = await page.goto(`${key.url}${c.page.path}`, { waitUntil: 'load' })
        const code = c.page.name === 'error' ? 404 : 200
        if (answer.status() !== code) throw new Error(`T1 answered ${c.page.path} with HTTP ${answer.status()}`)
        const href = await page.evaluate(() => document.querySelector('link[rel="stylesheet"][href*="/assets/css/screen.css"]')?.href ?? null)
        if (href === null || await (await context.request.get(href)).text() !== theme.files['assets/css/screen.css']) throw new Error(`T1's ${c.page.path} does not wear this design's theme`)
        if (plant) await page.evaluate(() => { document.documentElement.style.filter = 'invert(1)' })
        return await taken(page, root)
      } finally { await context.close() }
    }
    const onCanvas = async (c, html, theme, root) => {
      const context = await opened(c)
      try {
        const page = await context.newPage()
        await page.route('**/canvas?image=*', (r) => r.fulfill({ contentType: 'image/webp', body: webp }))
        await page.goto(`${server.url}/`)
        // a fixture's stylesheet is not in the canvas document, which holds the library's
        for (const e of own.values()) await page.addStyleTag({ content: e.css })
        await page.evaluate(([mode, markup]) => {
          document.documentElement.dataset.mode = mode
          document.getElementById('canvas').innerHTML = markup
        }, [c.mode, html])
        // DW-347: the theme's own scripts, so a module with no file rests here as it rests on the site
        await page.addScriptTag({ content: theme.files['assets/js/main.js'] })
        return await taken(page, root)
      } finally { await context.close() }
    }
    /** How Ghost's photograph differs from the canvas's, or null: at the matrix's numbers (playwright.config.mjs). */
    const difference = (name, ghost, canvas) => {
      const path = info.snapshotPath(name)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, canvas)
      try { expect(ghost).toMatchSnapshot(name); return null } catch (e) {
        const text = e.message.replace(/\u001b\[[0-9;]*m/g, '')
        return (text.match(/Expected an image .*?received [^.]*|[\d,]+ pixels \(ratio [\d.]+[^)]*\)/g) ?? [text.split('\n')[0]]).join(', ')
      }
    }

    // ── the designs ──────────────────────────────────────────────────────────────────────────────────────────
    let controlled = false
    let uploaded = false
    for (const [n, id] of subject.entries()) {
      const [category] = id.split('/')
      if (n === 0 || subject[n - 1].split('/')[0] !== category) say(`\n${category}${find(id) === undefined ? '' : ` ${find(id).categoryTitle}`}`)
      if (Date.now() > deadline) {
        failed.push('time')
        say(`  FAIL past the ${MINUTES}-minute budget (FIDELITY_MINUTES), with ${subject.slice(n).join(', ')} left`)
        break
      }
      const entry = find(id)
      const bad = []
      const notes = []
      const hidden = new Set()
      let compared = 0
      let stood = 0
      try {
        if (entry === undefined) throw new Error(refused[id])
        const cases = casesOf(entry, found, { routes: want.routes })
        if (cases.length === 0) throw new Error(`T1 has no page for ${entry.compileTarget.join(', ')}`)
        const content = filled(entry)
        const project = projectOf(entry, content, entry.compileTarget, copiesOf(entry))
        const pictures = rowsFor(fieldsIn(entry, content).filter((f) => f.type === 'image').flatMap((f) => f.values).filter((v) => typeof v === 'string'))
        const theme = pilots.compileProject(project, {
          theme: { name: THEME, version: '1.0.0', description: 'Fidelity' }, find, credit: false, postsPerPage: perPage,
          lists: want.routes ? { [CUSTOM]: [LISTED_BY] } : {}, pictures, pictureBytes: () => webp,
        })
        notes.push(...theme.js.atRest.map((m) => `${m} has no file yet`))
        await t1.upload(zipTheme(theme.files))
        if (want.routes && !uploaded) {
          await t1.routes(routing.yaml)
          // Ghost takes a new routes.yaml up a moment after it answers
          await expect.poll(async () => (await fetch(`${key.url}${COLLECTION}`)).status, { timeout: 60_000 }).toBe(200)
        }
        uploaded = true
        const docs = docsOf(project, find, routing.listed)
        const reads = readsOf(key.url, key.content)
        const draw = (c, o = {}) => drawn({
          docs, find, reads, page: c.page, member: c.member, perPage, pictures, lists: routing.lists, listed: routing.listed,
          subject: found[c.page.canvas] && { kind: c.page.canvas, slug: found[c.page.canvas].slug }, ...o,
        })
        const design = fingerprint(filesIn(own.has(id) ? join(pilots.FIXTURES, id) : join(REPO, 'packages/library/designs', id)))
        const root = `.${lib.rootClassOf(entry.html)}`

        if (!controlled) {
          // THE CONTROL: the first design's first page, inverted on T1 — the size the same, the colours not — against the same page as it
          // is, so nothing else can be what was caught; and its own section, where that is photographed
          const [c] = cases
          const plain = await onGhost(c, theme, root)
          const planted = await onGhost(c, theme, root, true)
          const missed = difference('control.png', planted.png, plain.png) === null || (plain.own !== null && difference('control-own.png', planted.own, plain.own) === null)
          if (missed) throw Object.assign(new Error('THE CONTROL WAS MISSED: a page changed on T1 compared as the same, so this run proves nothing'), { void: true })
          controlled = true
          say('  ok   control: a change planted on the live page is caught')
        }
        const home = cases.find((c) => c.page.name === 'home-routed')
        if (home !== undefined && isFeed(entry)) {
          // …and the routes' own: the same page drawn as if there were no collection must differ
          const bare = await drawn({ docs: docsOf(project, find), find, reads, page: home.page, member: 'anonymous', perPage, pictures })
          if (difference(`control-routes-${id.replace('/', '-')}.png`, (await onGhost(home, theme, root)).png, (await onCanvas(home, bare, theme, root)).png) === null) throw Object.assign(new Error('THE CONTROL WAS MISSED: Home under the collection compared as the same as Home without one'), { void: true })
          say('  ok   control: a canvas handed no routes is caught')
        }

        for (const c of cases) {
          try {
            const canvas = await onCanvas(c, await draw(c), theme, root)
            const ghost = await onGhost(c, theme, root)
            if (canvas.sections.length === 0 || canvas.sections.join() !== ghost.sections.join()) throw new Error(`T1's sections are ${ghost.sections.join(', ') || 'none'}, and the canvas's ${canvas.sections.join(', ') || 'none'}, so it was not compared`)
            const name = c.id.replaceAll('/', '-')
            const whole = difference(`${name}.png`, ghost.png, canvas.png)
            const own = (ghost.own === null) !== (canvas.own === null) ? 'drawn on one side alone' : ghost.own === null ? null : difference(`${name}-own.png`, ghost.own, canvas.own)
            const differs = [whole, own && `its own section: ${own}`].filter(Boolean).join(' · ') || null
            compared++
            if (canvas.stands) stood++
            for (const x of [...canvas.hidden, ...ghost.hidden]) hidden.add(x)
            const yes = differs === null ? null : standing(approved, c.id, design)
            if (yes !== null) notes.push(`${c.id}: ${differs} — approved ${yes.date}: ${yes.why}`)
            else if (differs !== null) bad.push(`${c.id}: ${differs}`)
          } catch (e) { bad.push(`${c.id}: ${why(e)}`) }
        }
        if (compared > 0 && stood === 0) bad.push('its own section is drawn on none of its pages, so nothing of it was compared')
        if (hidden.size > 0) notes.push(`not compared inside it: ${[...hidden].join(', ')}`)
      } catch (e) {
        if (e instanceof InUse || e.void) throw e
        bad.push(why(e))
      }
      say(`  ${bad.length === 0 ? 'ok  ' : 'FAIL'} ${id}${entry === undefined ? '' : ` ${entry.name} — ${compared} compared`}`)
      for (const line of [...bad, ...notes]) say(`         ${line}`)
      if (bad.length > 0) failed.push(id)
    }
    const red = subject.filter((id) => failed.includes(id)).length
    say(`\n${subject.length} design${subject.length === 1 ? '' : 's'}: ${red} failed · ${((Date.now() - deadline) / 60_000 + MINUTES).toFixed(1)} minutes`)
  } catch (e) {
    failed.push('run')
    say(why(e))
  } finally {
    await server?.close()
    try {
      const back = await t1?.restore()
      if (back) say(back)
    } catch (e) {
      failed.push('restore')
      say(`T1 WAS NOT PUT BACK — ${e.message}`)
    }
    say(failed.length === 0 ? 'fidelity: PASS' : `fidelity: FAIL — ${failed.join(', ')}`)
    mkdirSync(info.project.outputDir, { recursive: true })
    writeFileSync(join(info.project.outputDir, 'sheet.txt'), `${sheet.join('\n').trim()}\n`)
  }
  expect(failed, 'the sheet above says why').toEqual([])
})
