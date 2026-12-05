// Issue #10: Danger vs fires' stage (the danger map with the fires on top, its labels, numbers,
// legend and timeline) matches legacy screenshots within a set pixel tolerance, with and without
// the spotlight, on the day no FWI map was published and while playing.
//
// Same method as Fire map (docs/decisions/map-parity-checks.md): a fake requestAnimationFrame
// clock shared by both pages, local fonts, the same tolerance, nothing masked. Both pages get the
// same clicks and wheel steps, so they show the same view.
import { writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { openApp, openLegacy } from './legacy.ts'
import { clickMapDay, findFire, openMap } from './map.ts'
import { diffRatio, freezeAnimation, FRAME_T0, MAX_DIFF_RATIO, settle } from './shots.ts'

/** Frames drawn before each screenshot: two seconds of the fake clock. */
const MAP_FRAMES = 20

interface ShotCase {
  name: string
  lang: 'en' | 'fr'
  scheme: 'light' | 'dark'
  /** Map day, or the start-up day (Jul 12) when left out */
  day?: number
  /** Spotlight on (with the button on the map) */
  spot?: boolean
  /** Fires off (with the box in the tab) */
  noFires?: boolean
  /** Wheel steps toward a burning fire area (each zooms in by e^0.45) */
  zoom?: number
  /** Press Play and take the picture mid-way between two days, while the colours blend */
  play?: boolean
}

const CASES: ShotCase[] = [
  { name: 'start-up day, all of Canada', lang: 'en', scheme: 'light' },
  { name: 'May 10, no FWI map', lang: 'fr', scheme: 'dark', day: 39 },
  { name: 'spotlight, Aug 29, all of Canada', lang: 'en', scheme: 'light', day: 150, spot: true },
  { name: 'spotlight, zoomed in', lang: 'en', scheme: 'dark', spot: true, zoom: 3 },
  { name: 'fires off, Jun 15', lang: 'fr', scheme: 'light', day: 75, noFires: true },
  { name: 'playing: colours blend into the next day', lang: 'en', scheme: 'dark', play: true },
]

async function zoomToward(p: Page, at: { x: number; y: number }, steps: number) {
  const b = (await p.locator('#mapFx').boundingBox())!
  await p.mouse.move(b.x + at.x, b.y + at.y)
  for (let k = 0; k < steps; k++) await p.mouse.wheel(0, -300)
}

test.describe('Danger vs fires screenshots match legacy', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('Danger vs fires stage', async ({ browser }, info) => {
    test.setTimeout(600_000)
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
        await openMap(p, 'danger')
        if (c.day !== undefined) await clickMapDay(p, c.day)
        if (c.spot) await p.locator('#mapSpot').click()
        if (c.noFires) await p.locator('#dgOpt_fires').uncheck()
      }
      if (c.zoom) {
        const at = await findFire(app, { hot: true, minKm: 500 })
        for (const p of [legacy, app]) await zoomToward(p, at, c.zoom)
      }
      for (const p of [legacy, app]) {
        // pointer off the map and the glossary terms, so no tooltip shows
        await p.mouse.move(1430, 890)
        if (c.play) {
          // 8 frames at 2 days/s: 1.6 days on, so 0.6 into a day, where the next day's colours
          // are a third of the way in (legacy blends from 0.375 of a day, in steps of a sixth)
          await settle(p, MAP_FRAMES)
          await p.locator('#mapPlay').click()
          await p.mouse.move(1430, 890)
          await p.evaluate(() =>
            (window as unknown as { __frames: (n: number) => void }).__frames(8),
          )
        } else await settle(p, MAP_FRAMES)
      }
      if (c.spot) await expect(app.locator('#mapSpot')).toHaveAttribute('aria-pressed', 'true')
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
