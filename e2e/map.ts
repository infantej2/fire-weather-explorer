// Helpers for the Fire map and Danger vs fires parity tests: open a map mode on either page and
// move it to a day.
import { expect, type Page } from '@playwright/test'
import { closeGuideIfOpen } from './legacy.ts'

/**
 * Switches to Fire map (or Danger vs fires), closes its first-visit guide and waits until the fire
 * data and the daily FWI maps are in.
 */
export async function openMap(page: Page, mode: 'map' | 'danger' = 'map'): Promise<void> {
  await page.locator(`[data-mode="${mode}"]`).click()
  await closeGuideIfOpen(page)
  await expect(page.locator('#mapView')).toBeVisible()
  // the totals show once the hotspots are unpacked and the danger class bar once the daily FWI maps
  // are; that can take several seconds on a busy machine, so allow for it
  await expect(page.locator('#mapN')).not.toHaveText('0', { timeout: 30_000 })
  await expect(page.locator('#dgBar i')).toHaveCount(5, { timeout: 30_000 })
  // the canvas has its size once the map is awake, which also takes longer on a busy machine
  await expect
    .poll(() => page.locator('#mapFx').evaluate((c) => (c as HTMLCanvasElement).width), {
      timeout: 30_000,
    })
    .toBeGreaterThan(300)
}

/** Map days used by the tests: 0 = April 1, 2026. */
export const MAP_DAYS = 183

/**
 * Clicks the timeline under the map a little past the middle of day `d` (whole-pixel clicks stay inside it), as a user would. Both pages lay the
 * timeline out the same way (8 px margins, 183 equal slots), so the same click lands on the same day.
 */
export async function clickMapDay(page: Page, d: number): Promise<void> {
  const tl = page.locator('#mapTl')
  const box = (await tl.boundingBox())!
  const vb = await tl.evaluate((s) => (s as SVGSVGElement).viewBox.baseVal.width)
  const L = 8
  const pw = vb - 16
  const x = ((L + ((d + 0.8) * pw) / MAP_DAYS) / vb) * box.width
  await tl.click({ position: { x, y: box.height / 2 } })
}

/** The HUD text both pages show for the map's day. */
export async function mapHud(page: Page) {
  const text = (id: string) => page.locator('#' + id).evaluate((e) => e.textContent ?? '')
  return {
    date: await text('mapDate'),
    sub: await text('mapHudSub'),
    seen: await text('mapN'),
    today: await text('mapHa'),
    burning: await text('mapNew'),
  }
}

/** The Danger vs fires tab: both bars (segment widths and titles), the summary and the table. */
export async function dangerPanel(page: Page) {
  return page.evaluate(() => {
    const segs = (id: string) =>
      [...document.querySelectorAll<HTMLElement>('#' + id + ' i')].map(
        (i) => i.className + ' ' + i.style.width + ' ' + i.title,
      )
    return {
      area: segs('dgArea'),
      fire: segs('dgFire'),
      sum: document.getElementById('dgSum')!.textContent,
      table: document.getElementById('dgTab')!.textContent,
    }
  })
}

/** Today's danger numbers and the class bar's segment widths (shown in both map modes). */
export async function mapDangerHud(page: Page) {
  return page.evaluate(() => ({
    high: document.getElementById('dgHi')!.textContent,
    fresh: document.getElementById('dgNewT')!.textContent,
    freshHigh: document.getElementById('dgNewHi')!.textContent,
    bar: [...document.querySelectorAll<HTMLElement>('#dgBar i')].map(
      (i) => i.className + ' ' + i.style.width,
    ),
  }))
}

/**
 * Finds a point on the map canvas over a fire area seen by the map's day: moves the mouse over a
 * grid of points until the map shows the pointer cursor (legacy `pick` sets it over a fire area).
 * With `hot`, the area must also show heat on the day (its tip has a "with heat on" line); with
 * `minKm`, it must have been seen burning over at least that many km² so far (the tip's first
 * line about the area).
 * Returns the point relative to the canvas.
 */
export async function findFire(
  page: Page,
  { hot = false, minKm = 0, from = { x: 0.2, y: 0.2 } } = {},
): Promise<{ x: number; y: number }> {
  const fx = page.locator('#mapFx')
  const box = (await fx.boundingBox())!
  /** Whether the tip under the real pointer meets the `hot` and `minKm` asks. */
  const tipFits = () =>
    page.evaluate(
      ({ hot, minKm }) => {
        const tip = document.getElementById('tip')
        if (!tip || tip.hidden) return !hot && !minKm
        if (hot && !tip.querySelector('.hot')) return false
        if (minKm) {
          // the area's first line (on Danger vs fires it comes after the FWI line)
          const first = tip.innerHTML.split('<br>').find((l) => l.includes('km²')) ?? ''
          if (Number(first.replace(/ km².*/, '').replace(/\D/g, '')) < minKm) return false
        }
        return true
      },
      { hot, minKm },
    )
  // The scan runs in the page in one call, in the same row-by-row order as before. The map sets
  // its cursor synchronously in its pointermove handler, so a synthetic move tells whether a point
  // is over a fire area; for the tip checks the page gets a moment to render the tip. A real
  // mouse move and two round trips per point (1600 points) made this slow on CI (#39).
  const found = await fx.evaluate(
    async (c, { from, hot, minKm }) => {
      const el = c as HTMLCanvasElement
      const r = el.getBoundingClientRect()
      const tick = () => new Promise((res) => setTimeout(res, 0))
      const fits = () => {
        const tip = document.getElementById('tip')
        if (!tip || tip.hidden) return false
        if (hot && !tip.querySelector('.hot')) return false
        if (minKm) {
          const first = tip.innerHTML.split('<br>').find((l) => l.includes('km²')) ?? ''
          if (Number(first.replace(/ km².*/, '').replace(/\D/g, '')) < minKm) return false
        }
        return true
      }
      const hits: { x: number; y: number }[] = []
      for (let j = 0; j < 40; j++)
        for (let i = 0; i < 40; i++) {
          const x = Math.round(r.width * (from.x + (i / 40) * 0.6))
          const y = Math.round(r.height * (from.y + (j / 40) * 0.6))
          el.dispatchEvent(
            new PointerEvent('pointermove', {
              bubbles: true,
              pointerType: 'mouse',
              clientX: r.left + x,
              clientY: r.top + y,
            }),
          )
          if (el.style.cursor !== 'pointer') continue
          hits.push({ x, y })
          if (!hot && !minKm) return { at: { x, y }, hits }
          await tick()
          await tick()
          if (fits()) return { at: { x, y }, hits }
        }
      return { at: null, hits }
    },
    { from, hot, minKm },
  )
  // Check the point with the real mouse (the hover the caller sees). If the in-page scan missed
  // (the tip took longer to render), fall back to real moves over the fire areas it found.
  const tries = found.at ? [found.at, ...found.hits] : found.hits
  for (const { x, y } of tries) {
    await page.mouse.move(box.x + x, box.y + y)
    if ((await fx.evaluate((c) => (c as HTMLElement).style.cursor)) !== 'pointer') continue
    if (!hot && !minKm) return { x, y }
    try {
      await expect.poll(tipFits, { timeout: 1000 }).toBe(true)
      return { x, y }
    } catch {
      continue
    }
  }
  throw new Error('no fire area under the pointer')
}
