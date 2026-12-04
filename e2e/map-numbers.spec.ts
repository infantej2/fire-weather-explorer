// Issue #10: Fire map's daily totals for five fixed dates match legacy, and so do the texts built
// from them: the date and data line, the day's danger numbers and bar, the timeline and map tips,
// the Map tab's list of fires, and the cards for a reported fire and for a fire area.
//
// Both pages are driven through their own UI (mode button, timeline clicks, list, map clicks) and
// every value is compared as text, so number formats and non-breaking spaces count.
import { expect, test, type Page } from '@playwright/test'
import { openApp, openLegacy } from './legacy.ts'
import { clickMapDay, findFire, mapDangerHud, mapHud, openMap } from './map.ts'

/** Apr 1, May 2, Jul 12 (the start-up day), Aug 29 and Sep 30, 2026. */
const DAYS = [0, 31, 102, 150, 182]
const DATES = {
  en: ['Apr 1, 2026', 'May 2, 2026', 'Jul 12, 2026', 'Aug 29, 2026', 'Sep 30, 2026'],
  fr: ['1er avr. 2026', '2 mai 2026', '12 juill. 2026', '29 août 2026', '30 sept. 2026'],
}

/** The open tooltip's text, once it shows. */
async function tipText(page: Page): Promise<string> {
  await expect(page.locator('#tip')).toBeVisible()
  return (await page.locator('#tip').textContent()) ?? ''
}

/** Text of an element, as the page shows it (non-breaking spaces kept). */
const text = (page: Page, sel: string) => page.locator(sel).evaluate((e) => e.textContent ?? '')

for (const lang of ['en', 'fr'] as const) {
  test(`Fire map totals and texts match legacy · ${lang}`, async ({ browser }, info) => {
    test.setTimeout(240_000)
    const legacy = await (
      await browser.newContext({ viewport: { width: 1440, height: 900 } })
    ).newPage()
    const app = await (
      await browser.newContext({
        viewport: { width: 1440, height: 900 },
        baseURL: info.project.use.baseURL,
      })
    ).newPage()
    const errors: string[] = []
    app.on('pageerror', (e) => errors.push(String(e)))
    app.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await openLegacy(legacy, `#lang=${lang}`)
    await openApp(app, `#lang=${lang}`)
    const both = [legacy, app] as const
    for (const p of both) await openMap(p)

    // the start-up day
    expect(await mapHud(app)).toEqual(await mapHud(legacy))
    expect((await mapHud(app)).date).toBe(lang === 'en' ? 'Jul 12, 2026' : '12 juill. 2026')

    for (const [k, d] of DAYS.entries()) {
      for (const p of both) await clickMapDay(p, d)
      const want = await mapHud(legacy)
      const got = await mapHud(app)
      expect(got, `day ${d}`).toEqual(want)
      expect(got.date).toBe(DATES[lang][k])
      expect(await mapDangerHud(app), `day ${d} danger`).toEqual(await mapDangerHud(legacy))
      // the timeline tip for the same day
      const tl = []
      for (const p of both) {
        await p.locator('#mapTl').hover({ position: await timelinePoint(p, d) })
        tl.push(await tipText(p))
      }
      expect(tl[1], `day ${d} timeline tip`).toBe(tl[0])
    }
    // the Map tab: totals and the biggest fires
    for (const p of both) await p.locator('[data-ptab="mapctl"]').click()
    expect(await text(app, '#mapTotals')).toBe(await text(legacy, '#mapTotals'))
    expect(await text(app, '#mapTop')).toBe(await text(legacy, '#mapTop'))
    expect(await app.locator('#mapTop [data-fire]').count()).toBe(12)

    // the biggest fire's card, and the day it moves the map to
    for (const p of both) await p.locator('#mapTop [data-fire]').first().click()
    expect(await text(app, '#mapCard')).toBe(await text(legacy, '#mapCard'))
    expect(await mapHud(app)).toEqual(await mapHud(legacy))
    await expect(app.locator('#mapToSeason')).toBeVisible()
    // the fifth fire: no button to Season
    for (const p of both) await p.locator('#mapTop [data-fire]').nth(4).click()
    expect(await text(app, '#mapCard')).toBe(await text(legacy, '#mapCard'))
    await expect(app.locator('#mapToSeason')).toHaveCount(0)
    for (const p of both) await p.locator('#mapX').click()
    await expect(app.locator('#mapCard')).toBeHidden()

    // a fire area on the map: hover tip, then its card (zoomed out to all of Canada, on Jul 12)
    for (const p of both) {
      await p.locator('#mapFit').click()
      await clickMapDay(p, 102)
    }
    // let the fly-to from the list finish, then give both pages the same view again
    await app.waitForTimeout(900)
    for (const p of both) await p.locator('#mapFit').click()
    const at = await findFire(app)
    const box = async (p: Page) => (await p.locator('#mapFx').boundingBox())!
    const tips = []
    for (const p of both) {
      const b = await box(p)
      await p.mouse.move(b.x + at.x + 1, b.y + at.y)
      await p.mouse.move(b.x + at.x, b.y + at.y)
      tips.push(await tipText(p))
    }
    expect(tips[1]).toBe(tips[0])
    for (const p of both) {
      const b = await box(p)
      await p.mouse.click(b.x + at.x, b.y + at.y)
    }
    await expect(app.locator('#mapCard')).toBeVisible()
    expect(await text(app, '#mapCard')).toBe(await text(legacy, '#mapCard'))
    await expect(app.locator('#mapGo')).toBeVisible()

    // empty sea closes the card
    for (const p of both) {
      const b = await box(p)
      await p.mouse.click(b.x + 8, b.y + b.height - 8)
    }
    await expect(app.locator('#mapCard')).toBeHidden()
    await expect(legacy.locator('#mapCard')).toBeHidden()

    expect(errors).toEqual([])
  })
}

/** Point inside the timeline over day `d`, relative to it. */
async function timelinePoint(page: Page, d: number) {
  const tl = page.locator('#mapTl')
  const b = (await tl.boundingBox())!
  const vb = await tl.evaluate((s) => (s as SVGSVGElement).viewBox.baseVal.width)
  return { x: ((8 + ((d + 0.8) * (vb - 16)) / 183) / vb) * b.width, y: b.height / 2 }
}
