// Issue #10: Fire map's stage (the pixel map, its labels, totals, card and playback bar) matches
// legacy screenshots within a set pixel tolerance.
//
// Same method as Season and Fire lab (docs/decisions/season-parity-checks.md): a fake
// requestAnimationFrame clock shared by both pages, local fonts, the same tolerance, nothing
// masked. Both pages get the same clicks and wheel steps, so they show the same view.
import { writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { openApp, openLegacy } from './legacy.ts'
import { clickMapDay, findFire, openMap } from './map.ts'
import { diffRatio, freezeAnimation, FRAME_T0, MAX_DIFF_RATIO, settle } from './shots.ts'

/** Frames drawn before each screenshot: two seconds of the fake clock, so pulses and strikes are under way. */
const MAP_FRAMES = 20

interface ShotCase {
  name: string
  lang: 'en' | 'fr'
  scheme: 'light' | 'dark'
  /** Map day, or the start-up day (Jul 12) when left out */
  day?: number
  /** Wheel steps toward a burning fire area (each zooms in by e^0.45) */
  zoom?: number
  /** Click the fire area to open its card */
  card?: boolean
}

const CASES: ShotCase[] = [
  { name: 'start-up day, all of Canada', lang: 'en', scheme: 'light' },
  { name: 'May 31, all of Canada', lang: 'fr', scheme: 'dark', day: 60 },
  { name: 'close up: the pixel forest', lang: 'en', scheme: 'light', zoom: 10 },
  {
    name: 'zoomed in, a fire area picked',
    lang: 'en',
    scheme: 'dark',
    day: 150,
    zoom: 2,
    card: true,
  },
]

/** Zooms in with the wheel toward a point of the map, as a user would. */
async function zoomToward(p: Page, at: { x: number; y: number }, steps: number) {
  const b = (await p.locator('#mapFx').boundingBox())!
  await p.mouse.move(b.x + at.x, b.y + at.y)
  for (let k = 0; k < steps; k++) await p.mouse.wheel(0, -300)
}

async function clickMap(p: Page, at: { x: number; y: number }) {
  const b = (await p.locator('#mapFx').boundingBox())!
  await p.mouse.click(b.x + at.x, b.y + at.y)
}

test.describe('Fire map screenshots match legacy', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('Fire map stage', async ({ browser }, info) => {
    test.setTimeout(300_000)
    let previous: Buffer | null = null
    for (const c of CASES) {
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
        await openMap(p)
        if (c.day !== undefined) await clickMapDay(p, c.day)
      }
      if (c.zoom) {
        // zoom toward a large fire area burning on the day, found on the app's map
        const at = await findFire(app, { hot: true, minKm: 500 })
        for (const p of [legacy, app]) await zoomToward(p, at, c.zoom)
      }
      if (c.card) {
        // the pick radius shrinks as the map zooms in, so look for the area again at this zoom
        const at = await findFire(app, { hot: true })
        for (const p of [legacy, app]) await clickMap(p, at)
      }
      for (const p of [legacy, app]) {
        // move the pointer off the map and the glossary terms so no tooltip or hover outline shows
        await p.mouse.move(1430, 890)
        await settle(p, MAP_FRAMES)
      }
      if (c.card) await expect(app.locator('#mapCard')).toBeVisible()
      const want = await legacy.locator('.stage').screenshot()
      const got = await app.locator('.stage').screenshot()
      // the check can fail: another case's map differs well beyond the tolerance
      if (previous) expect((await diffRatio(app, previous, want)).ratio).toBeGreaterThan(0.05)
      previous = want
      const { ratio, size } = await diffRatio(app, want, got)
      const slug = c.name.replace(/\W+/g, '-')
      if (ratio > MAX_DIFF_RATIO || process.env.SHOTS_KEEP) {
        writeFileSync(info.outputPath(`${slug}-legacy.png`), want)
        writeFileSync(info.outputPath(`${slug}-app.png`), got)
      }
      console.log(
        `${c.name} (${c.lang}, ${c.scheme}): ${(ratio * 100).toFixed(3)}% of ${size} differ`,
      )
      expect(ratio, c.name).toBeLessThanOrEqual(MAX_DIFF_RATIO)
      await legacyContext.close()
      await appContext.close()
    }
  })
})
