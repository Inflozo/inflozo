// Story 7.29 (R-310, DW-108) — the theme-size budget's one judge: each limit with its control one byte under, the order it asks
// them in, and what it names as taking the room. A file's size is read off `length`, so a 230 MiB file is a stand-in, never memory.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { THEME_BUDGET, themeBudget } from './budget.ts'
import type { PictureRecord } from './compile.ts'

const MIB = 1024 * 1024
/** a file of `n` bytes, without allocating them: the judge reads `length` */
const bytes = (n: number) => ({ length: n }) as unknown as Uint8Array
const picture = (name: string, files: string[], size: number, templates = ['home.hbs']): PictureRecord => ({ name, files, bytes: size, templates })
const none = { pictures: {}, iconBytes: 0 }

test('(7.29) the ruled table (R-310): 45 MiB zipped, 230 MiB one file and all files unpacked', () => {
  assert.deepEqual(THEME_BUDGET, { zip: 47_185_920, entry: 241_172_480, unpacked: 241_172_480 })
})

test('(7.29) each limit fires one byte over it, and its control one byte under it passes', () => {
  const small = { 'index.hbs': 'x' }
  assert.equal(themeBudget(small, THEME_BUDGET.zip, none), null, 'a zip exactly at the budget passes')
  assert.deepEqual(themeBudget(small, THEME_BUDGET.zip + 1, none), { over: 'zip', size: THEME_BUDGET.zip + 1, limit: THEME_BUDGET.zip, top: [{ kind: 'other', bytes: 1 }] })
  const one = (n: number) => ({ 'assets/images/0123456789abcdef.webp': bytes(n) })
  const logo = { pictures: { p: picture('Huge logo', ['assets/images/0123456789abcdef.webp'], THEME_BUDGET.entry + 1) }, iconBytes: 0 }
  assert.equal(themeBudget(one(THEME_BUDGET.entry), 1, none), null)
  const entry = themeBudget(one(THEME_BUDGET.entry + 1), 1, logo)
  assert.equal(entry?.over, 'entry')
  assert.equal(entry?.file, 'assets/images/0123456789abcdef.webp')
  assert.equal(entry?.name, 'Huge logo', 'the file over is named by its image')
  const halves = (n: number) => ({ 'a.hbs': bytes(Math.floor(n / 2)), 'b.hbs': bytes(Math.ceil(n / 2)) })
  assert.equal(themeBudget(halves(THEME_BUDGET.unpacked), 1, none), null)
  assert.deepEqual(themeBudget(halves(THEME_BUDGET.unpacked + 1), 1, none)?.over, 'unpacked')
  // a file over that is no image is named by its path alone
  assert.equal(themeBudget({ 'big.hbs': bytes(THEME_BUDGET.entry + 1) }, 1, none)?.name, undefined)
})

test('(7.29) the order: the zip first, then one file, then all files', () => {
  const huge = { 'a.hbs': bytes(THEME_BUDGET.entry + 1), 'b.hbs': bytes(THEME_BUDGET.entry) }
  assert.equal(themeBudget(huge, THEME_BUDGET.zip + 1, none)?.over, 'zip')
  assert.equal(themeBudget(huge, 1, none)?.over, 'entry')
})

test('(7.29) what takes the room: each image by name with the template that first places it, Icons, Fonts and Everything else — largest first, five at most', () => {
  const files = {
    'assets/images/a.webp': bytes(30 * MIB), 'assets/images/b.webp': bytes(10 * MIB), 'assets/images/c.webp': bytes(3 * MIB),
    'assets/images/d.webp': bytes(2 * MIB), 'assets/images/e.webp': bytes(MIB),
    'assets/fonts/x.woff2': bytes(400_000), 'home.hbs': bytes(5000), 'assets/css/screen.css': bytes(20_000),
  }
  const record = {
    pictures: {
      a: picture('Hero', ['assets/images/a.webp'], 30 * MIB, ['home.hbs', 'tag.hbs']),
      b: picture('Team', ['assets/images/b.webp'], 10 * MIB, ['post.hbs']),
      c: picture('Map', ['assets/images/c.webp'], 3 * MIB),
      d: picture('Logo', ['assets/images/d.webp'], 2 * MIB),
      e: picture('Badge', ['assets/images/e.webp'], MIB),
    },
    iconBytes: 3000,
  }
  const v = themeBudget(files, THEME_BUDGET.zip + 1, record)
  assert.deepEqual(v?.top, [
    { kind: 'image', bytes: 30 * MIB, name: 'Hero', file: 'home.hbs' },
    { kind: 'image', bytes: 10 * MIB, name: 'Team', file: 'post.hbs' },
    { kind: 'image', bytes: 3 * MIB, name: 'Map', file: 'home.hbs' },
    { kind: 'image', bytes: 2 * MIB, name: 'Logo', file: 'home.hbs' },
    { kind: 'image', bytes: MIB, name: 'Badge', file: 'home.hbs' },
  ])
  // with fewer images, the inline icons, the fonts and the rest each take their place by size (DW-108: the icons count)
  const few = themeBudget({ 'assets/images/a.webp': bytes(46 * MIB), 'assets/fonts/x.woff2': bytes(400_000), 'home.hbs': bytes(5000) }, THEME_BUDGET.zip + 1, {
    pictures: { a: picture('Hero', ['assets/images/a.webp'], 46 * MIB) }, iconBytes: 3000,
  })
  assert.deepEqual(few?.top, [
    { kind: 'image', bytes: 46 * MIB, name: 'Hero', file: 'home.hbs' },
    { kind: 'fonts', bytes: 400_000 },
    { kind: 'icons', bytes: 3000 },
    { kind: 'other', bytes: 2000 },
  ])
})

test('(7.29) the guard\'s use: the rows\' stored bytes as the zip, no file — the images alone, nothing else invented', () => {
  const v = themeBudget({}, 46 * MIB, { pictures: { a: picture('Huge logo', [], 46 * MIB) }, iconBytes: 0 })
  assert.deepEqual(v, { over: 'zip', size: 46 * MIB, limit: THEME_BUDGET.zip, top: [{ kind: 'image', bytes: 46 * MIB, name: 'Huge logo', file: 'home.hbs' }] })
  assert.equal(themeBudget({}, THEME_BUDGET.zip, { pictures: { a: picture('Huge logo', [], THEME_BUDGET.zip) }, iconBytes: 0 }), null)
})
