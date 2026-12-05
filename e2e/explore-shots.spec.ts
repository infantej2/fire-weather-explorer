// Issue #9: What drives what's stage (the chart, its labels, key and marker, the readout and the
// sentences) matches legacy screenshots within a set pixel tolerance.
//
// Same method as Season, Fire lab and Fire map (docs/decisions/season-parity-checks.md): a fake
// requestAnimationFrame clock shared by both pages, local fonts, the same tolerance, nothing
// masked, and a guard that each case differs from the one before. The marker's pulse is an
// endless CSS animation, so screenshots are taken with CSS animations stopped at their start
// (Playwright's `animations: 'disabled'`) on both pages. Sweep frames are not screenshotted.
import { writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { openExplore, setExControl, type TopicId } from './explore.ts'
import { openApp, openLegacy } from './legacy.ts'
import { diffRatio, freezeAnimation, FRAME_T0, MAX_DIFF_RATIO, settle } from './shots.ts'

interface ShotCase {
  name: string
  lang: 'en' | 'fr'
  scheme: 'light' | 'dark'
  topic: TopicId
  set?: [string, number | string][]
  /** Click on the chart at these fractions of its width and height */
  click?: [number, number]
}

const CASES: ShotCase[] = [
  { name: 'wind, starting values', lang: 'en', scheme: 'light', topic: 'wind' },
  {
    name: 'rain, 12 mm on a dry layer',
    lang: 'fr',
    scheme: 'dark',
    topic: 'rain',
    set: [
      ['rain', 12],
      ['dmc', 90],
    ],
  },
  {
    name: 'BUI map',
    lang: 'fr',
    scheme: 'light',
    topic: 'bui',
    set: [
      ['dmc', 100],
      ['dc', 450],
    ],
  },
  {
    name: 'FWI map, marker moved on the chart',
    lang: 'en',
    scheme: 'dark',
    topic: 'fwi',
    click: [0.7, 0.3],
  },
  {
    name: 'fuel, C-7 added',
    lang: 'en',
    scheme: 'light',
    topic: 'fuel',
    set: [
      ['fuel', 'C7'],
      ['ws', 35],
    ],
  },
]

async function setUp(p: Page, c: ShotCase) {
  await openExplore(p)
  await p.locator(`[data-q="${c.topic}"]`).click()
  for (const [k, v] of c.set ?? []) await setExControl(p, k, v)
  if (c.click) {
    const b = (await p.locator('#exChart').boundingBox())!
    await p.mouse.move(b.x + b.width * c.click[0], b.y + b.height * c.click[1])
    await p.mouse.down()
    await p.mouse.up()
  }
  // move the pointer off the stage, let the draw-in (1.4 s) finish, then draw frames
  await p.mouse.move(1430, 890)
  await p.waitForTimeout(400)
  await settle(p, 20)
}

test.describe('What drives what screenshots match legacy', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('What drives what stage', async ({ browser }, info) => {
    test.setTimeout(240_000)
    let previous: Buffer | null = null
    for (const c of CASES) {
      const ctx = (base?: string) =>
        browser.newContext({
          viewport: { width: 1440, height: 900 },
          colorScheme: c.scheme,
          ...(base ? { baseURL: base } : {}),
        })
      const legacyContext = await ctx()
      const appContext = await ctx(info.project.use.baseURL)
      const legacy = await legacyContext.newPage()
      const app = await appContext.newPage()
      for (const p of [legacy, app]) await p.addInitScript(freezeAnimation, FRAME_T0)
      await openLegacy(legacy, `#lang=${c.lang}`)
      await openApp(app, `#lang=${c.lang}`)
      for (const p of [legacy, app]) await setUp(p, c)
      for (const p of [legacy, app]) await expect(p.locator('#exChart')).not.toHaveClass(/drawin/)
      const shot = (p: Page) => p.locator('.stage').screenshot({ animations: 'disabled' })
      const want = await shot(legacy)
      const got = await shot(app)
      // the check can fail: another case's stage differs well beyond the tolerance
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
