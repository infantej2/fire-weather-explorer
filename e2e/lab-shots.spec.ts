// Issue #8: Fire lab's stage (the three.js hillside, its labels and outputs) matches legacy
// screenshots within a set pixel tolerance.
//
// Same method as Season (docs/decisions/season-parity-checks.md, lab-parity-checks.md): a fake
// requestAnimationFrame clock shared by both pages, local fonts, nothing masked. Both pages run the
// same three.js r128 code (the legacy page gets it from node_modules through page.route), so the
// WebGL output is expected to match as closely as the 2D scenes do.
import { writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { LAB_CASES, setUpCase } from './lab.ts'
import { openApp, openLegacy } from './legacy.ts'
import { diffRatio, freezeAnimation, FRAME_T0, MAX_DIFF_RATIO, settle } from './shots.ts'

/**
 * Frames drawn before each screenshot. The lab scene has no easing: one frame lays out the burn
 * and the trees, the next few move the flames, smoke and embers to the same clock time.
 */
const LAB_FRAMES = 6

interface ShotCase {
  /** Index into LAB_CASES */
  lab: number
  lang: 'en' | 'fr'
  scheme: 'light' | 'dark'
}

const CASES: ShotCase[] = [
  { lab: 0, lang: 'en', scheme: 'light' },
  { lab: 1, lang: 'en', scheme: 'light' },
  { lab: 2, lang: 'fr', scheme: 'dark' },
  { lab: 3, lang: 'en', scheme: 'dark' },
]

/** Waits until the hillside has sized its canvas, then resets the turntable timer and draws frames. */
async function drawLab(page: Page) {
  await expect
    .poll(() => page.locator('#labCanvas').evaluate((c) => (c as HTMLCanvasElement).width))
    .toBeGreaterThan(300)
  // the plot starts turning by itself after nine seconds without a touch (legacy); a zero wheel
  // event counts as a touch on both pages and moves nothing, so the camera stays put
  await page
    .locator('#labCanvas')
    .dispatchEvent('wheel', { deltaY: 0, bubbles: true, cancelable: true })
  await settle(page, LAB_FRAMES)
}

test.describe('Fire lab screenshots match legacy', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('Fire lab stage', async ({ browser }, info) => {
    test.setTimeout(240_000)
    let previous: Buffer | null = null
    for (const c of CASES) {
      const lc = LAB_CASES[c.lab]!
      const legacyContext = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: c.scheme,
      })
      const legacy = await legacyContext.newPage()
      const appContext = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: c.scheme,
        baseURL: info.project.use.baseURL,
      })
      const app = await appContext.newPage()
      for (const p of [legacy, app]) await p.addInitScript(freezeAnimation, FRAME_T0)
      await openLegacy(legacy, `#lang=${c.lang}`)
      await openApp(app, `#lang=${c.lang}`)
      for (const p of [legacy, app]) {
        await setUpCase(p, lc)
        // move the pointer off the scene and the glossary terms so no tooltip shows
        await p.mouse.move(1430, 890)
        await drawLab(p)
      }
      const want = await legacy.locator('.stage').screenshot()
      const got = await app.locator('.stage').screenshot()
      // the check can fail: another case's scene differs well beyond the tolerance
      if (previous) expect((await diffRatio(app, previous, want)).ratio).toBeGreaterThan(0.05)
      previous = want
      const { ratio, size } = await diffRatio(app, want, got)
      const label = `${lc.name} · ${c.scheme} · ${c.lang}`
      const dir = process.env.SHOTS_DIR
      if (dir) {
        const base = `${dir}/lab-${c.lab}-${c.scheme}-${c.lang}`
        writeFileSync(`${base}-legacy.png`, want)
        writeFileSync(`${base}-new.png`, got)
      }
      await info.attach(`lab-${c.lab}-legacy.png`, { body: want, contentType: 'image/png' })
      await info.attach(`lab-${c.lab}-new.png`, { body: got, contentType: 'image/png' })
      info.annotations.push({
        type: 'pixel diff',
        description: `${label}: ${(ratio * 100).toFixed(3)}% of ${size}`,
      })
      console.log(`${label}: ${(ratio * 100).toFixed(3)}% of ${size}`)
      expect(ratio, `${label} differs in ${(ratio * 100).toFixed(2)}% of pixels`).toBeLessThan(
        MAX_DIFF_RATIO,
      )
      await legacyContext.close()
      await appContext.close()
    }
  })
})
