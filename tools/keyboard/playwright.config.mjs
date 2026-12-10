// Story 5.9 — the keyboard journey's runner configuration (NFR-6(d), R-146).
//
// Run it through `bash tools/keyboard/run-keyboard-gate.sh`, which boots `next dev` with INFLOZO_HARNESS=1 on a free
// port and passes the address in. Started anywhere else it refuses, because without that harness there is no editor
// to drive and a green run would mean nothing.
//
// NO IMAGE OF ITS OWN, unlike the render matrix: nothing here is photographed, so the fonts and the exact Chromium
// build are not load-bearing and the browser the repository already installs is the browser this drives. Retries are
// 0 for the same reason the RLS gate has none — a keyboard rule that passes on the second try is not a rule.

import { defineConfig } from '@playwright/test'

if (!process.env.KEYBOARD_BASE_URL) {
  throw new Error('the keyboard journey runs against the harness the gate boots — bash tools/keyboard/run-keyboard-gate.sh')
}

export default defineConfig({
  testDir: '.',
  // Story 5.22: and the floor's touch journeys, which may tap — kept out of the journey, whose first test refuses a pointer
  // Story 6.5: and mode resolution — the truth table over FR-E4's three inputs and the theme-way/canvas-way agreement sweep
  // Story 8.1's Review: and the image library — the optimiser and the upload's queue, with Supabase stood in for
  // Story 9.1a: and A1's headers, rendered statically — their I/O matrix's browser rows, scripts on and truly off
  testMatch: ['journey.spec.mjs', 'floor.spec.mjs', 'mode.spec.mjs', 'assets.spec.mjs', 'headers.spec.mjs'],
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.KEYBOARD_BASE_URL,
    browserName: 'chromium',
    headless: true,
    // NO POINTER AT ALL (NFR-6(d): "run with no pointer events"). The spec's own first test reads this file's
    // sibling and refuses if a mouse API appears in it; this is the other half — a touch screen would give the
    // editor a second input path and the hold-to-hover state that goes with it.
    hasTouch: false,
    // PINNED, AND THE WIDTH IS LOAD-BEARING SINCE STORY 5.22: below 1280 a fine pointer gets D8's compact editor
    // (R-202), so every journey that expects today's full editor needs this window. It was Playwright's default and
    // written nowhere; the 720 journeys set their own, and `floor.spec.mjs` its devices.
    viewport: { width: 1280, height: 720 },
  },
})
