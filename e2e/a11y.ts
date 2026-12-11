// Helpers for the accessibility and phone pass (chunk 10, #11).
import { expect, type Page } from '@playwright/test'
import { closeGuideIfOpen } from './legacy.ts'

export const MODES = ['season', 'lab', 'explore', 'map', 'danger'] as const
export type Mode = (typeof MODES)[number]

/** Legacy's layout changes at 1000 px and 600 px: one size inside each of the three ranges. */
export const BREAKPOINTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 900, height: 1000 },
  { name: 'phone', width: 390, height: 844 },
] as const

/**
 * Switches to a mode with its header button and closes the mode's first-visit guide. The app
 * opens in Season, whose guide `openApp` already closed.
 */
export async function openMode(page: Page, mode: Mode, firstVisit = mode !== 'season') {
  await page.locator(`[data-mode="${mode}"]`).click()
  if (firstVisit) await closeGuideIfOpen(page)
  await expect(page.locator(`[data-mode="${mode}"]`)).toHaveAttribute('aria-selected', 'true')
  // the map modes: wait until the data is unpacked and the canvas has its size (as e2e/map.ts)
  if (mode === 'map' || mode === 'danger') {
    await expect(page.locator('#mapN')).not.toHaveText('0', { timeout: 30_000 })
    await expect
      .poll(() => page.locator('#mapFx').evaluate((c) => (c as HTMLCanvasElement).width))
      .toBeGreaterThan(300)
    // and the base layer has had its first draw: until then #mapBase shows at its pixel size,
    // half its drawn size, which a layout check can catch on a slow run (#39)
    await expect
      .poll(() => page.locator('#mapBase').evaluate((c) => (c as HTMLElement).style.width))
      .not.toBe('')
  }
}

/** The panel tabs of the current mode, in order. */
export const panelTabs = (page: Page) =>
  page
    .locator('[data-ptab]')
    .evaluateAll((es) =>
      es.filter((e) => !(e as HTMLElement).hidden).map((e) => e.getAttribute('data-ptab')!),
    )

/** Opens a panel tab and waits for its content (on-demand panes load first). */
export async function openTab(page: Page, tab: string) {
  await page.locator(`[data-ptab="${tab}"]`).click()
  await expect(page.locator(`[data-pane="${tab}"]`)).toBeAttached()
  await expect(page.locator(`[data-pane="${tab}"] > *`).first()).toBeAttached()
}

/**
 * Waits for running transitions and animations that end (a button changing colour, the panel
 * sliding), so a check sees the settled page and not a frame in between.
 */
export async function settled(page: Page) {
  await page.waitForTimeout(100)
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  )
}
