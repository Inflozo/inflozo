// Story 7.34 — the fidelity lane's runner. The comparison's two numbers are the RENDER MATRIX'S, read from its own configuration, and
// so is the refusal to run outside its image. One test, one worker: T1 is one site, wearing one theme at a time.

import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'
import matrix from '../matrix/playwright.config.mjs'

const { threshold, maxDiffPixelRatio } = matrix.expect.toHaveScreenshot

export default defineConfig({
  testDir: '.',
  testMatch: 'fidelity.spec.mjs',
  // a difference's three pictures — the canvas (expected), Ghost (actual) and the difference — and the sheet
  outputDir: './test-results',
  // the canvas's photograph is the "snapshot", taken in the same run: nothing is committed, so nothing is ever updated
  updateSnapshots: 'none',
  snapshotDir: join(tmpdir(), 'inflozo-fidelity'),
  snapshotPathTemplate: '{snapshotDir}/{arg}{ext}',
  workers: 1,
  retries: 0,
  reporter: 'list',
  expect: { toMatchSnapshot: { threshold, maxDiffPixelRatio } },
  // Playwright waits for ever by default, and one page that never loads would take the whole night
  use: { browserName: 'chromium', headless: true, navigationTimeout: 60_000, actionTimeout: 60_000 },
})
