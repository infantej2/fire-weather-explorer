// Issue #10: Fire map's Play, Pause and scrubbing work. The same steps run on the legacy page and on
// the app, so the test also shows the app behaves as legacy did.
import { expect, test, type Page } from '@playwright/test'
import { openApp, openLegacy } from './legacy.ts'
import { clickMapDay, openMap } from './map.ts'

const date = (p: Page) => p.locator('#mapDate').textContent()
const EN_MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']

/** Map day (0 = April 1) from an English "Jul 12, 2026" date. */
async function dayOf(p: Page): Promise<number> {
  const m = /^(\w+) (\d+), 2026$/.exec((await date(p)) ?? '')
  if (!m) throw new Error('no date')
  const start = [0, 30, 61, 91, 122, 153][EN_MONTHS.indexOf(m[1]!)]!
  return start + Number(m[2]) - 1
}

/** Presses on the timeline at day `from`, drags to day `to` and lets go. */
async function scrub(p: Page, from: number, to: number) {
  const tl = p.locator('#mapTl')
  const b = (await tl.boundingBox())!
  const vb = await tl.evaluate((s) => (s as SVGSVGElement).viewBox.baseVal.width)
  const x = (d: number) => b.x + ((8 + ((d + 0.8) * (vb - 16)) / 183) / vb) * b.width
  const y = b.y + b.height / 2
  await p.mouse.move(x(from), y)
  await p.mouse.down()
  for (let k = 1; k <= 8; k++) await p.mouse.move(x(from + ((to - from) * k) / 8), y)
  await p.mouse.up()
}

for (const which of ['legacy', 'app'] as const) {
  test(`play, pause and scrub · ${which}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    if (which === 'legacy') await openLegacy(page)
    else await openApp(page)
    await openMap(page)
    const play = page.locator('#mapPlay')
    // the app's button says Run (#65); the legacy page goes back to Play once it is pressed
    const ready = which === 'app' ? /Run/ : /Run|Play/
    await expect(play).toHaveText(ready)
    expect(await dayOf(page)).toBe(102)

    // Play moves through the days. Playback runs at 2 days per second, but like legacy it caps each
    // frame at 100 ms, so on a busy machine it runs slower: only ask that the day moves on
    await play.click()
    await expect(play).toHaveText(/Pause/)
    await expect.poll(() => dayOf(page), { timeout: 15_000 }).toBeGreaterThanOrEqual(104)

    // Pause stops it where it is
    await play.click()
    await expect(play).toHaveText(ready)
    const held = await dayOf(page)
    await page.waitForTimeout(1200)
    expect(await dayOf(page)).toBe(held)

    // scrub: drag along the timeline, the map follows the pointer
    await scrub(page, 20, 60)
    expect(await dayOf(page)).toBe(60)
    await scrub(page, 150, 90)
    expect(await dayOf(page)).toBe(90)

    // pressing the timeline while playing stops playback
    await play.click()
    await expect(play).toHaveText(/Pause/)
    await clickMapDay(page, 40)
    await expect(play).toHaveText(ready)
    expect(await dayOf(page)).toBe(40)

    // the arrows step one day and stop playback
    await play.click()
    await page.locator('#mapNext').click()
    await expect(play).toHaveText(ready)
    const after = await dayOf(page)
    await page.locator('#mapPrev').click()
    expect(await dayOf(page)).toBe(after - 1)

    // speed: 2, 4, 8, 1, then 2 days per second again
    const speed = page.locator('#mapSpeed')
    const seen = []
    for (let k = 0; k < 5; k++) {
      seen.push(await speed.textContent())
      await speed.click()
    }
    expect(seen).toEqual(['2 days/s', '4 days/s', '8 days/s', '1 day/s', '2 days/s'])

    // at the last day, Play starts the season again from April 1
    await clickMapDay(page, 182)
    expect(await date(page)).toBe('Sep 30, 2026')
    await play.click()
    await expect(play).toHaveText(/Pause/)
    expect(await dayOf(page)).toBeLessThan(10)
    await play.click()

    // leaving the map stops playback
    await play.click()
    await expect(play).toHaveText(/Pause/)
    await page.locator('[data-mode="season"]').click()
    await page.locator('[data-mode="map"]').click()
    await expect(play).toHaveText(ready)
  })
}
