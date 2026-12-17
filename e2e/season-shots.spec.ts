// Issue #7, check 2: Season's forest floor and timeline match legacy screenshots within a set
// pixel tolerance.
//
// Animation is made deterministic, not masked: before each page loads, requestAnimationFrame is
// replaced by a queue that only runs when the test calls __frames(n), on a fake clock that starts
// at the same time on both pages and moves 100 ms per frame. Both pages visit the same days and
// draw the same frames at the same timestamps, so the scene's easing and its animated parts
// (flames, smoke, rain, birds, deer) are in the same state. CSS animations (view fade, number flash, chart draw-in) last at
// most one second and are over before the screenshot.
import { writeFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { goToDay, openApp, openLegacy, pickSeason, type SeasonPick } from './legacy.ts'
import { diffRatio, freezeAnimation, FRAME_T0, MAX_DIFF_RATIO, settle } from './shots.ts'

interface ShotCase {
  name: string
  lang: 'en' | 'fr'
  scheme: 'light' | 'dark'
  season: SeasonPick
  days: number[]
}

const CASES: ShotCase[] = [
  {
    name: 'real on2026',
    lang: 'en',
    scheme: 'light',
    season: { real: 'on2026' },
    days: [20, 102, 160],
  },
  {
    name: 'invented heat',
    lang: 'en',
    scheme: 'light',
    season: { made: 'heat' },
    days: [5, 70, 76],
  },
  { name: 'real lyt2021', lang: 'fr', scheme: 'dark', season: { real: 'lyt2021' }, days: [89] },
]

test.describe('Season screenshots match legacy', () => {
  // these tests drive two pages step by step; on shared CI runners, next to the WebGL tests in
  // other workers, they can need more than the default 30 s
  test.describe.configure({ timeout: 120_000 })
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const c of CASES) {
    test(`${c.name} · ${c.scheme} · ${c.lang}`, async ({ browser, page }, info) => {
      const legacyContext = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: c.scheme,
      })
      const legacy = await legacyContext.newPage()
      await page.emulateMedia({ colorScheme: c.scheme })
      for (const p of [legacy, page]) await p.addInitScript(freezeAnimation, FRAME_T0)
      await openLegacy(legacy, `#lang=${c.lang}`)
      await openApp(page, `#lang=${c.lang}`)
      // the view switch is new (#48): without it the stage bar shows legacy's title
      await page.locator('.viewswitch').evaluate((e) => ((e as HTMLElement).hidden = true))
      for (const p of [legacy, page]) {
        await pickSeason(p, c.season)
        // move the pointer off the timeline and glossary terms so no tooltip shows
        await p.mouse.move(1430, 890)
      }

      let previous: Buffer | null = null
      for (const day of c.days) {
        for (const p of [legacy, page]) {
          await goToDay(p, day)
          await settle(p)
        }
        for (const part of ['.stage', '.dock'] as const) {
          const want = await legacy.locator(part).screenshot()
          if (part === '.stage') {
            // the check can fail: another day's scene differs well beyond the tolerance
            if (previous)
              expect((await diffRatio(page, previous, want)).ratio).toBeGreaterThan(0.05)
            previous = want
          }
          const got = await page.locator(part).screenshot()
          const { ratio, size } = await diffRatio(page, want, got)
          const label = `${part.slice(1)}-day${day}`
          // SHOTS_DIR=/some/dir keeps the images for a look by eye
          const dir = process.env.SHOTS_DIR
          if (dir) {
            const base = `${dir}/${c.name.replace(' ', '-')}-${c.scheme}-${c.lang}-${label}`
            writeFileSync(`${base}-legacy.png`, want)
            writeFileSync(`${base}-new.png`, got)
          }
          await info.attach(`${label}-legacy.png`, { body: want, contentType: 'image/png' })
          await info.attach(`${label}-new.png`, { body: got, contentType: 'image/png' })
          info.annotations.push({
            type: 'pixel diff',
            description: `${label}: ${(ratio * 100).toFixed(3)}% of ${size}`,
          })
          console.log(
            `${c.name} ${c.scheme} ${c.lang} ${label}: ${(ratio * 100).toFixed(3)}% of ${size}`,
          )
          expect(ratio, `${label} differs in ${(ratio * 100).toFixed(2)}% of pixels`).toBeLessThan(
            MAX_DIFF_RATIO,
          )
        }
      }
      await legacyContext.close()
    })
  }
})
