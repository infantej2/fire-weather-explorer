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
import { expect, test, type Page } from '@playwright/test'
import { goToDay, openApp, openLegacy, pickSeason, type SeasonPick } from './legacy.ts'

/**
 * Tolerance: a pixel counts as different when any colour channel differs by more than
 * CHANNEL_TOLERANCE (out of 255); at most MAX_DIFF_RATIO of the pixels may differ.
 * The two pages draw the same frame with the same code, so the budget only absorbs
 * anti-aliasing noise in text and SVG strokes.
 */
const CHANNEL_TOLERANCE = 32
const MAX_DIFF_RATIO = 0.005

/** Animation clock at the first frame, ms; each frame adds 100 ms. */
const FRAME_T0 = 42_000

function freezeAnimation(FRAME_T0: number) {
  let queue: [number, FrameRequestCallback][] = []
  let id = 0
  window.requestAnimationFrame = (cb) => {
    queue.push([++id, cb])
    return id
  }
  window.cancelAnimationFrame = (n) => {
    queue = queue.filter((e) => e[0] !== n)
  }
  let clock = FRAME_T0
  ;(window as unknown as { __frames: (n: number) => void }).__frames = (n) => {
    for (let k = 0; k < n; k++) {
      clock += 100
      const run = queue
      queue = []
      run.forEach((e) => e[1](clock))
    }
  }
}

/** Frames drawn per settle: at 100 ms each the scene's easing toward the new day converges. */
const SETTLE_FRAMES = 300

async function settle(page: Page) {
  // let CSS animations (at most 1 s) finish, then draw frames; frame times only move forward
  // (the scene skips a frame less than 28 ms after the last), the same on both pages
  await page.waitForTimeout(1200)
  await page.evaluate((n) => {
    ;(window as unknown as { __frames: (n: number) => void }).__frames(n)
  }, SETTLE_FRAMES)
}

/** Fraction of pixels that differ between two PNGs, computed in the browser. */
async function diffRatio(page: Page, a: Buffer, b: Buffer) {
  return page.evaluate(
    async ([a64, b64, tol]) => {
      const load = async (s: string) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + s
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, c.width, c.height)
      }
      const [x, y] = await Promise.all([load(a64 as string), load(b64 as string)])
      if (x.width !== y.width || x.height !== y.height)
        return { ratio: 1, size: `${x.width}x${x.height} vs ${y.width}x${y.height}` }
      let n = 0
      for (let i = 0; i < x.data.length; i += 4) {
        const d = Math.max(
          Math.abs(x.data[i]! - y.data[i]!),
          Math.abs(x.data[i + 1]! - y.data[i + 1]!),
          Math.abs(x.data[i + 2]! - y.data[i + 2]!),
        )
        if (d > (tol as number)) n++
      }
      return { ratio: n / (x.width * x.height), size: `${x.width}x${x.height}` }
    },
    [a.toString('base64'), b.toString('base64'), CHANNEL_TOLERANCE] as const,
  )
}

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
