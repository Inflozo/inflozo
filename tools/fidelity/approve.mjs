// Story 7.34, R-323 — THE OWNER'S YES TO A DIFFERENCE, recorded: pnpm fidelity --approve <case> [<case>…] "<why>"
// Claude shows him both pictures and the difference in the chat, and runs this on his yes. A case is a line of the sheet
// (a22/1/home/1440/light). It stands until the design's own files change.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { casesOf, fingerprint } from './cases.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const DESIGNS = join(HERE, '../../packages/library/designs')
const { entry } = await import('../pilot-theme.mjs')

const cases = process.argv.slice(2, -1)
const why = process.argv.at(-1).trim()
/** every page there could be: whether T1 has it is the run's to say */
const anywhere = Object.fromEntries(['tag', 'author', 'post', 'page'].map((k) => [k, { path: '/x/' }]))
const path = join(HERE, 'approved.json')
const approved = JSON.parse(readFileSync(path, 'utf8'))
try {
  // a case in the last place is a forgotten reason
  if (cases.length === 0 || why === '' || /^[a-z0-9]+\/\d+\//.test(why)) throw new Error('usage: pnpm fidelity --approve <case> [<case>…] "<why>"')
  for (const id of cases) {
    const design = id.split('/').slice(0, 2).join('/')
    if (!/^[a-z0-9]+\/\d+\//.test(id) || !existsSync(join(DESIGNS, design))) throw new Error(`${id} names no design`)
    const e = entry(design)
    const known = [false, true].flatMap((routes) => casesOf(e, anywhere, { routes })).map((c) => c.id)
    if (!known.includes(id)) throw new Error(`${design} has no case ${id}; it has ${known.join(', ')}`)
    approved[id] = { why, date: new Date().toISOString().slice(0, 10), design: fingerprint(Object.fromEntries(readdirSync(join(DESIGNS, design)).map((f) => [f, readFileSync(join(DESIGNS, design, f))]))) }
  }
  writeFileSync(path, `${JSON.stringify(Object.fromEntries(Object.entries(approved).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`)
  console.log(`approved: ${cases.join(', ')}`)
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
