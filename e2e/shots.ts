// Screenshot comparison helpers shared by the parity tests: a fake animation clock and a
// pixel diff with a stated tolerance. See docs/decisions/season-parity-checks.md.
import type { Page } from '@playwright/test'

/**
 * Tolerance: a pixel counts as different when any colour channel differs by more than
 * CHANNEL_TOLERANCE (out of 255); at most MAX_DIFF_RATIO of the pixels may differ.
 * The two pages draw the same frame with the same code, so the budget only absorbs
 * anti-aliasing noise in text and SVG strokes.
 */
export const CHANNEL_TOLERANCE = 32
export const MAX_DIFF_RATIO = 0.005

/** Animation clock at the first frame, ms; each frame adds 100 ms. */
export const FRAME_T0 = 42_000

export function freezeAnimation(FRAME_T0: number) {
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
export const SETTLE_FRAMES = 300

export async function settle(page: Page, frames = SETTLE_FRAMES) {
  // let CSS animations (at most 1 s) finish, then draw frames; frame times only move forward
  // (the scene skips a frame less than 28 ms after the last), the same on both pages
  await page.waitForTimeout(1200)
  await page.evaluate((n) => {
    ;(window as unknown as { __frames: (n: number) => void }).__frames(n)
  }, frames)
}

/** Fraction of pixels that differ between two PNGs, computed in the browser. */
export async function diffRatio(page: Page, a: Buffer, b: Buffer) {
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
