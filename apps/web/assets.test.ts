import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ACCEPT, ASSET_WORDS as W, bytesLabel, dayLabel, downloadName, findImages, fit, hashParam, imageMeta, imagesIn, imagesNamed, inFolder, isImageId, isLogo, kindOf, noneFound, objectNames, pictureAt, refusal, renditionWidths, sectionsNaming, SHARE_LINK_DAYS, shrunkFrom, SOURCE_MIMES, sourceLabel, sourceMime, spaceLabel, toastOf, usedLabel } from './lib/assets.ts'
import { PLANS, storageBytes } from './lib/plan.ts'

/* STORY 8.1 — the image library's pure half, at each edge of the spec's matrix. */

const KB = 1024
const MB = 1024 * 1024
const CAP = PLANS.free.uploadMb

test('the stored size: inside 2400, its shape kept, never enlarged', () => {
  assert.deepEqual(fit(4000, 3000), { w: 2400, h: 1800 })
  assert.deepEqual(fit(3000, 4500), { w: 1600, h: 2400 })
  assert.deepEqual(fit(600, 300), { w: 600, h: 300 })
  assert.deepEqual(fit(2400, 2400), { w: 2400, h: 2400 })
  assert.deepEqual(fit(2401, 10), { w: 2400, h: 10 })
  assert.deepEqual(fit(10000, 1), { w: 2400, h: 1 }, 'never to nothing')
})

test('its smaller widths: each of 400, 800 and 1600 that is narrower, widest first', () => {
  assert.deepEqual(renditionWidths(2400), [1600, 800, 400])
  assert.deepEqual(renditionWidths(1601), [1600, 800, 400])
  assert.deepEqual(renditionWidths(1600), [800, 400])
  assert.deepEqual(renditionWidths(800), [400])
  assert.deepEqual(renditionWidths(600), [400])
  assert.deepEqual(renditionWidths(400), [])
})

test('the objects an upload is: a WebP and its widths, or one SVG', () => {
  assert.deepEqual(objectNames('image/webp', 2400), { original: 'original.webp', 1600: '1600.webp', 800: '800.webp', 400: '400.webp' })
  assert.deepEqual(objectNames('image/webp', 400), { original: 'original.webp' })
  assert.deepEqual(objectNames('image/svg+xml', 2400), { original: 'original.svg' })
  assert.deepEqual(objectNames('image/svg+xml', null), { original: 'original.svg' })
})

test('what may be chosen, by its type — or by its name, where the system gives it none', () => {
  for (const [name, type] of [['a.jpg', 'image/jpeg'], ['a.png', 'image/png'], ['a.webp', 'image/webp'], ['a.JPEG', ''], ['a.b.webp', '']] as const) assert.equal(kindOf({ name, type }), 'raster', name)
  assert.equal(kindOf({ name: 'logo.svg', type: 'image/svg+xml' }), 'svg')
  assert.equal(kindOf({ name: 'logo.SVG', type: '' }), 'svg')
  for (const [name, type] of [['a.gif', 'image/gif'], ['a.pdf', 'application/pdf'], ['a.mp4', 'video/mp4'], ['a.heic', 'image/heic'], ['a.avif', 'image/avif'], ['holiday', ''], ['jpg', 'text/plain'], ['a.constructor', ''], ['constructor', 'constructor']] as const) {
    assert.equal(kindOf({ name, type }), null, name)
  }
  assert.equal(ACCEPT, 'image/jpeg,image/png,image/webp,image/svg+xml')
})

test('what stops a file before it is read, in the spec’s words', () => {
  const file = (name: string, type: string, size: number) => refusal({ name, type, size }, CAP)
  assert.equal(file('photo.jpg', 'image/jpeg', 4 * MB), null)
  assert.equal(file('photo.jpg', 'image/jpeg', CAP * MB), null, 'exactly the cap passes')
  assert.equal(file('photo.jpg', 'image/jpeg', CAP * MB + 1), `photo.jpg is ${CAP}.1 MB. Images can be up to ${CAP} MB each.`, 'and one byte more never reads as the cap')
  assert.equal(file('photo.jpg', 'image/jpeg', 14 * MB), 'photo.jpg is 14 MB. Images can be up to 10 MB each.')
  assert.equal(file('notes.pdf', 'application/pdf', 4 * KB), "notes.pdf isn't a JPG, PNG, SVG or WebP.")
  assert.equal(file('film.mp4', 'video/mp4', 90 * MB), "film.mp4 isn't a JPG, PNG, SVG or WebP.", 'its type before its size')
  assert.equal(file('photo.jpg', 'image/jpeg', 0), "We couldn't read photo.jpg. The file may be damaged.")
  assert.equal(W.types(CAP), 'JPG, PNG, SVG or WebP · up to 10 MB each')
})

test('a size, as a person reads one', () => {
  assert.equal(bytesLabel(380 * KB), '380 KB')
  assert.equal(bytesLabel(4.2 * MB), '4.2 MB')
  assert.equal(bytesLabel(14 * MB), '14 MB')
  assert.equal(bytesLabel(12), '1 KB')
  assert.equal(bytesLabel(0), '0 KB')
  assert.equal(bytesLabel(MB - 1), '1 MB', 'never "1024 KB"')
  assert.equal(W.count(240 * KB, 610 * KB), '240 KB of 610 KB')
})

test('the toast: one image, several, and none that became smaller', () => {
  const image = (name: string, from: number, to: number) => ({ name, from, to })
  assert.deepEqual(toastOf([image('photo.jpg', 4.2 * MB, 380 * KB)]), { words: 'Optimized:', sizes: '4.2 MB → 380 KB' })
  assert.deepEqual(toastOf([image('a', 4.2 * MB, 380 * KB), image('b', 4.2 * MB, 380 * KB), image('c', 4.2 * MB, 366.4 * KB)]), { words: 'Optimized 3 images:', sizes: '12.6 MB → 1.1 MB' })
  assert.deepEqual(toastOf([image('small.png', 2 * KB, 3 * KB)]), { words: 'Uploaded small.png', sizes: null })
  assert.deepEqual(toastOf([image('same.png', 3 * KB, 3 * KB)]), { words: 'Uploaded same.png', sizes: null })
  assert.deepEqual(toastOf([image('nearly.png', 3 * KB, 3 * KB - 9)]), { words: 'Uploaded nearly.png', sizes: null }, 'never "3 KB → 3 KB"')
  assert.deepEqual(toastOf([image('a', KB, 2 * KB), image('b', KB, 2 * KB)]), { words: 'Uploaded 2 images', sizes: null })
})

/* ───────── STORY 8.2 — finding one. */

const tile = (display_name: string, bytes = KB, mime = 'image/webp') => ({ display_name, bytes, mime })
/** newest first, as the library is read */
const LIBRARY = [tile('img10.jpg', 300 * KB), tile('old-logo.png', 20 * KB), tile('Hero-shot.JPG', 2.1 * MB), tile('mark.svg', 4 * KB, 'image/svg+xml'), tile('img2.jpg', 300 * KB), tile('a hero.webp', 90 * KB)]
const names = (o: Parameters<typeof findImages>[1]) => findImages(LIBRARY, o).map((i) => i.display_name)

test('R-327: Logos is every SVG and any image with the word in its name; Photos is the rest', () => {
  for (const name of ['old-logo.png', 'Logo2.webp', 'Logos.png', 'LOGO.png', 'logo.jpg', 'my_logo_final.png', 'the logo (1).png', 'AcmeLogo.png', 'NASALogo.png', 'logoDark.png']) assert.ok(isLogo(tile(name)), name)
  for (const name of ['catalogo.jpg', 'logout.png', 'prologo.webp', 'logotipo.png', 'Logotipo.png', 'hero.jpg', 'lógos.png']) assert.ok(!isLogo(tile(name)), name)
  assert.ok(isLogo(tile('drawing.svg', KB, 'image/svg+xml')), 'an SVG, whatever it is called')
  assert.ok(!isLogo(tile('drawing.svg', KB)), 'by what is stored, never by the name’s ending')
  // each in exactly one
  assert.deepEqual([...names({ type: 'photos' }), ...names({ type: 'logos' })].sort(), names({}).sort())
  assert.deepEqual(names({ type: 'logos' }), ['old-logo.png', 'mark.svg'])
})

test('the search: in the name, in any case, however an accent was typed', () => {
  assert.deepEqual(names({ q: 'HERO' }), ['Hero-shot.JPG', 'a hero.webp'])
  assert.deepEqual(names({ q: '  hero ' }), ['Hero-shot.JPG', 'a hero.webp'])
  assert.deepEqual(names({ q: '   ' }), names({}))
  assert.deepEqual(names({ q: 'zebra' }), [])
  // never a pattern
  assert.deepEqual(names({ q: 'img.' }), [])
  // a Mac's "é" is two characters
  assert.equal(findImages([tile('cafe\u0301.jpg')], { q: 'CAF\u00c9' }).length, 1)
})

test('the sort: newest as they come, names A to Z with 2 before 10, and the largest first by the size the tile shows', () => {
  assert.deepEqual(names({ sort: 'newest' }), LIBRARY.map((i) => i.display_name))
  assert.deepEqual(names({ sort: 'name' }), ['a hero.webp', 'Hero-shot.JPG', 'img2.jpg', 'img10.jpg', 'mark.svg', 'old-logo.png'])
  // two of one size stay newest first
  assert.deepEqual(names({ sort: 'size' }), ['Hero-shot.JPG', 'img10.jpg', 'img2.jpg', 'a hero.webp', 'old-logo.png', 'mark.svg'])
})

test('all three together, and the list handed in is left as it was', () => {
  const before = [...LIBRARY]
  assert.deepEqual(names({ q: 'G', type: 'photos', sort: 'name' }), ['Hero-shot.JPG', 'img2.jpg', 'img10.jpg'])
  assert.deepEqual(names({ q: 'o', type: 'logos', sort: 'size' }), ['old-logo.png'])
  assert.deepEqual(LIBRARY, before)
})

test('what is said where nothing is found, and how many are', () => {
  assert.equal(noneFound('HERO', 'all'), 'No images match “HERO”.')
  assert.equal(noneFound(' x ', 'logos'), 'No logos match “x”.')
  assert.equal(noneFound('', 'logos'), 'No logos yet.')
  assert.equal(noneFound(' ', 'photos'), 'No photos yet.')
  assert.deepEqual([W.found(0), W.found(1), W.found(3)], ['0 images', '1 image', '3 images'])
  assert.deepEqual((['all', 'photos', 'logos'] as const).map((t) => W.type(t, 48)), ['All · 48', 'Photos', 'Logos'])
})

test('the panel’s row: a size and a type', () => {
  assert.equal(imageMeta(tile('hero-shot.jpg', 380 * KB)), '380 KB · WebP')
  assert.equal(imageMeta(tile('mark.svg', 4 * KB, 'image/svg+xml')), '4 KB · SVG')
})

test('every page of the app loads this file through its shell, so it names the runtime’s two lists and never its index, which holds both emitters', () => {
  assert.doesNotMatch(readFileSync('lib/assets.ts', 'utf8'), /from '@inflozo\/section-runtime'/)
})

/* ───────── STORY 8.3 — the space, in words. */

test('the meter: what is used rounds DOWN, so it never reads as the limit while there is room; nothing is "0 MB"', () => {
  assert.equal(spaceLabel({ plan: 'free', used: 48 * MB }), '48 MB of 100 MB')
  assert.equal(spaceLabel({ plan: 'pro', used: 312 * MB }), '312 MB of 5 GB')
  assert.equal(spaceLabel({ plan: 'free', used: 0 }), '0 MB of 100 MB')
  assert.equal(usedLabel({ plan: 'free', used: 500 }), '0 MB', 'less than a kilobyte is not one')
  assert.equal(usedLabel({ plan: 'free', used: 3.25 * MB }), '3.2 MB')
  assert.equal(usedLabel({ plan: 'free', used: 380 * KB + 900 }), '380 KB')
  assert.equal(usedLabel({ plan: 'free', used: storageBytes('free') - 1 }), '99.9 MB', 'never "100 MB of 100 MB" with a byte to spare')
  assert.equal(usedLabel({ plan: 'free', used: storageBytes('free') }), '100 MB')
  assert.equal(usedLabel({ plan: 'pro', used: storageBytes('pro') - 1 }), '4.9 GB')
  assert.equal(usedLabel({ plan: 'pro', used: 1.25 * 1024 * MB }), '1.2 GB')
})

test('a file that does not fit: what it needs rounds UP and what is left DOWN, so the two never read as if it fitted', () => {
  assert.equal(W.noRoom('photo.jpg', 610 * KB, 200 * KB), 'photo.jpg needs 610 KB, and you have 200 KB left.')
  assert.equal(W.noRoom('a.jpg', 610 * KB + 1, 610 * KB - 1), 'a.jpg needs 611 KB, and you have 609 KB left.')
  assert.equal(W.noRoom('a.jpg', MB + 1, MB - 1), 'a.jpg needs 1.1 MB, and you have 1023 KB left.')
  assert.equal(W.noRoom('a.jpg', 300, 0), 'a.jpg needs 1 KB, and you have 0 KB left.')
  assert.equal(W.full('a.jpg'), "a.jpg wasn't uploaded. Your library is full.")
  // and the sizes it has always shown, unchanged
  assert.deepEqual([bytesLabel(1), bytesLabel(1023), bytesLabel(1.25 * MB), bytesLabel(2 * 1024 * MB)], ['1 KB', '1 KB', '1.3 MB', '2 GB'])
})

/* STORY 8.4 — where an image is used: the ids a doc names (moved here from `lib/canvas.ts`), the sections that name one, the folder
   guard a delete removes by, and the words. */

const PIC = '6f1c2b0a-0000-4000-8000-00000000a729'
const OTHER = '6f1c2b0a-0000-4000-8000-00000000c0de'
const at = (layerName: string, content: unknown, hidden = false) => ({ layerName, content, hidden })

test('an image id is a lowercase UUID, found anywhere in a section’s content; a pool picture, an uppercase id and a text are none', () => {
  assert.equal(isImageId(PIC), true)
  for (const no of [PIC.toUpperCase(), 'feature-03', `${PIC} `, 7, null, undefined]) assert.equal(isImageId(no), false, String(no))
  assert.deepEqual(imagesIn({ hero: PIC, logos: [{ src: OTHER }, { src: 'feature-03' }], deep: { a: { b: [PIC] } }, n: 3 }), [PIC, OTHER, PIC])
  // every doc and every section, hidden ones too, each id once: the index counts on the safe side
  assert.deepEqual(imagesNamed({ home: { instances: [at('Hero', { hero: PIC }), at('Logos', { x: OTHER }, true)] }, post: { instances: [at('Again', { y: PIC })] } }), [PIC, OTHER])
  assert.deepEqual(imagesNamed({}), [])
  // the control: canvas.ts re-exports the very two
  assert.match(readFileSync('lib/canvas.ts', 'utf8'), /export \{ imagesIn, imagesNamed \} from '\.\/assets\.ts'/)
})

test('the sections that name an image, by Layers’ names: a hidden one too, each once, and a nameless one as “Section”', () => {
  const docs = { site: { instances: [at('Header — Rail', { logo: PIC })] }, home: { instances: [at('Hero', { hero: PIC }), at('Grid', { hero: OTHER }), at('  ', { a: [PIC] }, true), at('Header — Rail', { logo: PIC })] } }
  assert.deepEqual(sectionsNaming(docs, PIC), ['Header — Rail', 'Hero', W.section])
  assert.deepEqual(sectionsNaming(docs, OTHER), ['Grid'])
  assert.deepEqual(sectionsNaming(docs, '6f1c2b0a-0000-4000-8000-000000000000'), [])
})

test('the folder guard: the owner’s own folder, and nothing that climbs out of it or names nothing', () => {
  const U = '00000000-0000-4000-8000-0000000000aa'
  assert.equal(inFolder(U, `${U}/${PIC}/original.webp`), true)
  for (const no of [`00000000-0000-4000-8000-0000000000bb/${PIC}/original.webp`, `${U}/../x/original.webp`, `${U}//original.webp`, `${U}/./original.webp`, `${U}/`, U, `x${U}/a.webp`, 7, null]) assert.equal(inFolder(U, no), false, String(no))
})

test('the chip and the window say how many projects, in the singular for one', () => {
  assert.equal(W.used(1), 'Used in 1 project')
  assert.equal(W.used(2), 'Used in 2 projects')
  assert.equal(W.inUse(2), "This image is used in 2 projects. Those spots will show an empty placeholder until you replace it. This can't be undone.")
  assert.equal(W.inUse(1), "This image is used in 1 project. Those spots will show an empty placeholder until you replace it. This can't be undone.")
  assert.equal(W.deleteTitle('street.jpg'), 'Delete street.jpg?')
  assert.equal(W.unused, "This image isn't used in any project. This can't be undone.")
  assert.equal(W.deleted('street.jpg'), 'street.jpg is deleted.')
  assert.equal(W.notDeleted('street.jpg'), "We couldn't delete street.jpg just now. Try again in a moment.")
  // serious: no exclamation, no emoji, on any of the delete's words (Appendix H)
  for (const words of [W.checking, W.unchecked, W.unused, W.inUse(3), W.signedOutDelete, W.notDeleted('a'), W.deleted('a'), W.deleteImage]) assert.doesNotMatch(words, /[!\p{Extended_Pictographic}]/u, words)
})

/* ───────── STORY 8.5 — S10d's facts, its Download's name, and the words of every outcome. */

test('8.5 the customer\'s own file: one of the four an upload accepts, by its type or its name — the same four the migration checks', () => {
  assert.deepEqual([...SOURCE_MIMES], ACCEPT.split(','), 'one list: what may be chosen is what a source may be')
  // (Story 8.5's Review) and the database's check, as the architecture's SCHEMA.sql holds it (the RLS gate holds the migrations to that file):
  // a type added to the upload alone would have every upload of it refused 23514 at `add_asset`, over a column only S10d reads
  const schema = readFileSync(join(import.meta.dirname, '..', '..', '_bmad-output', 'planning-artifacts', 'architecture', 'architecture-Inflozo-2026-08-19', 'SCHEMA.sql'), 'utf8')
  const checked = /source_mime\s+text check \(source_mime in \(([^)]*)\)\)/.exec(schema)?.[1]
  assert.deepEqual(checked?.split(',').map((t) => t.trim().replace(/'/g, '')), [...SOURCE_MIMES], 'the migration checks the same four')
  assert.equal(sourceMime({ name: 'harbour.jpg', type: 'image/jpeg' }), 'image/jpeg')
  assert.equal(sourceMime({ name: 'harbour.JPEG', type: '' }), 'image/jpeg')
  assert.equal(sourceMime({ name: 'mark.svg', type: '' }), 'image/svg+xml')
  for (const [name, type] of [['a.gif', 'image/gif'], ['holiday', ''], ['a.constructor', '']] as const) assert.equal(sourceMime({ name, type }), null, name)
})

test('8.5 the facts: a type by its name, "optimized from JPG"; the size before struck only where it became smaller and reads so — the toast\'s own rule', () => {
  assert.deepEqual(['image/webp', 'image/svg+xml', 'image/jpeg', 'image/png', 'image/gif'].map(sourceLabel), ['WebP', 'SVG', 'JPG', 'PNG', 'GIF'])
  assert.equal(W.optimizedFrom(sourceLabel('image/jpeg')), 'optimized from JPG')
  assert.equal(shrunkFrom(1.3 * MB, 310 * KB), '1.3 MB')
  assert.equal(shrunkFrom(310 * KB, 1.3 * MB), null, 'larger is not struck')
  assert.equal(shrunkFrom(380 * KB + 10, 380 * KB), null, 'what reads the same is not struck')
  // the toast says the same two numbers
  assert.deepEqual(toastOf([{ name: 'harbour.jpg', from: 1.3 * MB, to: 310 * KB }]), { words: 'Optimized:', sizes: '1.3 MB → 310 KB' })
})

test('8.5 Download\'s file: the name\'s stem and the type it is stored as', () => {
  assert.equal(downloadName('harbour.jpg', 'image/webp'), 'harbour.webp')
  assert.equal(downloadName('boats.final.png', 'image/webp'), 'boats.final.webp')
  assert.equal(downloadName('mark.svg', 'image/svg+xml'), 'mark.svg')
  assert.equal(downloadName('no stem', 'image/webp'), 'no stem.webp')
  assert.equal(downloadName('.hidden', 'image/webp'), '.hidden.webp', 'a leading dot is no stem')
})

test('8.5 a day as S10d writes it, in the viewer\'s zone', () => {
  assert.equal(dayLabel('2026-12-09T12:00:00Z', 'UTC'), 'Dec 9, 2026')
  assert.equal(dayLabel('2026-12-09T23:30:00Z', 'Asia/Kolkata'), 'Dec 10, 2026')
  assert.equal(`${W.uploaded} ${dayLabel('2026-08-12T09:00:00Z', 'UTC')} · ${W.replacedOn(dayLabel('2026-12-09T09:00:00Z', 'UTC'))}`, 'Uploaded Aug 12, 2026 · replaced Dec 9, 2026')
})

test('8.5 every address of an image carries its hash, so a replaced file is a new one; a sample has none', () => {
  assert.equal(hashParam('0123456789abcdef'.repeat(4)), '&hash=0123456789abcdef')
  assert.equal(hashParam(undefined), '')
  assert.equal(pictureAt('/canvas', { id: 'x', hash: 'ab'.repeat(32) }, 400), '/canvas?image=x&w=400&hash=abababababababab')
  assert.equal(pictureAt('/canvas', { id: 'feature-01' }, 800), '/canvas?image=feature-01&w=800')
})

test('8.5 the words: a replace that does not fit says what it adds rounded UP and what is left DOWN; Copy URL says how long the link lives', () => {
  assert.equal(W.noRoomMore('lighthouse.jpg', 119.2 * KB, 50.8 * KB), 'lighthouse.jpg needs 120 KB more, and you have 50 KB left.')
  assert.equal(W.copied(SHARE_LINK_DAYS), 'Copied. Anyone with this URL can see the image for 7 days.')
  assert.equal(W.replaced('harbour.jpg'), 'harbour.jpg is replaced. Your projects show the new image now, and your live sites after their next ship.')
  assert.equal(W.alreadyAs('lighthouse.jpg', 'street.jpg'), 'lighthouse.jpg is already in your library, as street.jpg.')
  assert.equal(W.same('lighthouse.jpg'), 'lighthouse.jpg is the file this image already has, so nothing changed.')
  // R-330: S10d's button is not the editor's
  assert.notEqual(W.replaceFile, W.replace)
})
