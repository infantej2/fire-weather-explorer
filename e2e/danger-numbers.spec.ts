// Issue #10: Danger vs fires' numbers for five fixed dates match legacy, and so do the texts built
// from them: the date and data line (with the day no FWI map was published), the day's danger
// numbers and bar, the timeline tip, the Danger vs fires tab (both bars, summary, table), the map's
// FWI tip, the legend, the spotlight button and the Sources tab. Also checks that the spotlight
// button and the tab's boxes stay in step, as legacy `setSpot` keeps them.
//
// Both pages are driven through their own UI and every value is compared as text, so number
// formats and non-breaking spaces count.
import { expect, test, type Page } from '@playwright/test'
import { closeGuideIfOpen, openApp, openLegacy } from './legacy.ts'
import { clickMapDay, dangerPanel, findFire, mapDangerHud, mapHud, openMap } from './map.ts'

/** Apr 1, May 10 (no FWI map published), Jul 12 (the start-up day), Aug 29 and Sep 30, 2026. */
const DAYS = [0, 39, 102, 150, 182]

async function tipText(page: Page): Promise<string> {
  await expect(page.locator('#tip')).toBeVisible()
  return (await page.locator('#tip').textContent()) ?? ''
}

const text = (page: Page, sel: string) => page.locator(sel).evaluate((e) => e.textContent ?? '')

/**
 * The text of each heading, paragraph, list item, table cell, label and key entry under `sel`.
 * Legacy's markup is indented, so runs of ASCII white space count as one space (non-breaking
 * spaces still count).
 */
const blocks = (page: Page, sel: string) =>
  page
    .locator(sel)
    .evaluate((e) =>
      [...e.querySelectorAll('h2,h3,p,li,th,td,label,.dgl,.dgkey span')].map((b) =>
        (b.textContent ?? '').replace(/[ \n\t]+/g, ' ').trim(),
      ),
    )

/** Point inside the timeline over day `d`, relative to it. */
async function timelinePoint(page: Page, d: number) {
  const tl = page.locator('#mapTl')
  const b = (await tl.boundingBox())!
  const vb = await tl.evaluate((s) => (s as SVGSVGElement).viewBox.baseVal.width)
  return { x: ((8 + ((d + 0.8) * (vb - 16)) / 183) / vb) * b.width, y: b.height / 2 }
}

/**
 * Finds a point on the map over rated land with no fire area: the tip shows only the FWI line
 * (one bold line) and the cursor is not the pointer.
 */
async function findRated(page: Page): Promise<{ x: number; y: number }> {
  const fx = page.locator('#mapFx')
  const box = (await fx.boundingBox())!
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 20; i++) {
      const x = Math.round(box.width * (0.3 + (i / 20) * 0.4))
      const y = Math.round(box.height * (0.3 + (j / 20) * 0.4))
      await page.mouse.move(box.x + x, box.y + y)
      if ((await fx.evaluate((c) => (c as HTMLElement).style.cursor)) === 'pointer') continue
      const tip = page.locator('#tip:not([hidden])')
      if ((await tip.count()) && (await tip.locator('br').count()) === 0) return { x, y }
    }
  throw new Error('no rated place under the pointer')
}

async function hoverBoth(pages: readonly Page[], at: { x: number; y: number }) {
  const tips = []
  for (const p of pages) {
    const b = (await p.locator('#mapFx').boundingBox())!
    await p.mouse.move(b.x + at.x + 1, b.y + at.y)
    await p.mouse.move(b.x + at.x, b.y + at.y)
    tips.push(await tipText(p))
  }
  return tips
}

for (const lang of ['en', 'fr'] as const) {
  test(`Danger vs fires numbers and texts match legacy · ${lang}`, async ({ browser }, info) => {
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
    for (const p of both) await openMap(p, 'danger')
    await expect(app.locator('[data-pane="dangerctl"]')).toBeVisible()

    // what doesn't change with the day: legend, spotlight button, the tab's fixed text
    for (const sel of ['#dgLegend', '#mapSpot'])
      expect(await text(app, sel), sel).toBe(await text(legacy, sel))
    expect(await app.locator('#mapSpot').getAttribute('title')).toBe(
      await legacy.locator('#mapSpot').getAttribute('title'),
    )
    await expect(app.locator('#mapSpot')).toBeVisible()
    await expect(app.locator('#dgLegend')).toBeVisible()
    await expect(app.locator('#mapLegend')).toBeHidden()

    for (const d of DAYS) {
      for (const p of both) await clickMapDay(p, d)
      expect(await mapHud(app), `day ${d}`).toEqual(await mapHud(legacy))
      expect(await mapDangerHud(app), `day ${d} danger`).toEqual(await mapDangerHud(legacy))
      expect(await dangerPanel(app), `day ${d} panel`).toEqual(await dangerPanel(legacy))
      const tl = []
      for (const p of both) {
        await p.locator('#mapTl').hover({ position: await timelinePoint(p, d) })
        tl.push(await tipText(p))
      }
      expect(tl[1], `day ${d} timeline tip`).toBe(tl[0])
    }
    // the day with no FWI map says so
    for (const p of both) await clickMapDay(p, 39)
    expect((await mapHud(app)).sub).toBe(
      lang === 'en'
        ? '2026 · no FWI map was published for this day'
        : '2026 · aucune carte de l’IFM publiée ce jour-là',
    )
    // the whole tab, on the start-up day
    for (const p of both) await clickMapDay(p, 102)
    const tab = '[data-pane="dangerctl"]'
    expect(await blocks(app, tab)).toEqual(await blocks(legacy, tab))

    // tips on the map at Fit Canada: rated land with no fire, then a fire area (FWI line, then its numbers)
    for (const p of both) await p.locator('#mapFit').click()
    const place = await findRated(app)
    const t1 = await hoverBoth(both, place)
    expect(t1[1]).toBe(t1[0])
    expect(t1[1]).toMatch(
      lang === 'en' ? /^FWI \d+ · .+ on Jul 12$/ : /^IFM \d+ · .+ le 12 juill\.$/,
    )
    const fire = await findFire(app, { hot: true })
    const t2 = await hoverBoth(both, fire)
    expect(t2[1]).toBe(t2[0])

    // the spotlight button and the boxes stay in step on both pages
    for (const p of both) {
      await p.locator('#dgOpt_fires').uncheck()
      await p.locator('#mapSpot').click()
      await expect(p.locator('#mapSpot')).toHaveAttribute('aria-pressed', 'true')
      await expect(p.locator('#dgOpt_spot')).toBeChecked()
      await expect(p.locator('#dgOpt_fires')).toBeChecked()
      await p.locator('#dgOpt_spot').uncheck()
      await expect(p.locator('#mapSpot')).toHaveAttribute('aria-pressed', 'false')
      await expect(p.locator('#dgOpt_fires')).toBeChecked()
      // the pulse box is the same option as Fire map's
      await p.locator('#dgOpt_pulse').uncheck()
      await p.locator('[data-mode="map"]').click()
      await closeGuideIfOpen(p)
      await p.locator('[data-ptab="mapctl"]').click()
      await expect(p.locator('#mapOpt_pulse')).not.toBeChecked()
      await p.locator('#mapOpt_pulse').check()
      await p.locator('[data-mode="danger"]').click()
      await expect(p.locator('#dgOpt_pulse')).toBeChecked()
    }

    // the Sources tab
    for (const p of both) await p.locator('[data-ptab="about-danger"]').click()
    // the mode's own sources block (the glossary and About blocks after it are shared)
    const src = '[data-pane="about-danger"] .srcsec >> nth=0'
    await expect(app.locator(src)).toBeVisible()
    expect(await blocks(app, src)).toEqual(await blocks(legacy, src))

    expect(errors).toEqual([])
  })
}
