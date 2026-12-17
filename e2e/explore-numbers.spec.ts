// Issue #9: each What drives what experiment matches legacy at 10 sampled points, in English and
// French. Both pages are driven through their own UI (question buttons, sliders, the chart, Sweep,
// Season values) and compared as text: the chart's whole SVG markup (every curve, axis, label and
// marker), the readout and sentences, the stage bar and the Experiments tab. The Sources tab is
// compared too (its sources-and-method part: the shared glossary and About block are checked
// with Season).
import { expect, test, type Browser, type Page } from '@playwright/test'
import {
  AXES,
  TOPICS,
  exReadout,
  openExplore,
  paneBlocks,
  samples,
  setExControl,
} from './explore.ts'
import { goToDay, openApp, openLegacy } from './legacy.ts'

// two pages driven step by step, 60 sampled states each
test.describe.configure({ timeout: 240_000 })

async function openBoth(browser: Browser, page: Page, lang: string, day?: number) {
  const legacy = await (await browser.newContext()).newPage()
  await openLegacy(legacy, `#lang=${lang}`)
  await openApp(page, `#lang=${lang}`)
  const pages = [legacy, page] as const
  for (const p of pages) {
    if (day !== undefined) await goToDay(p, day)
    await openExplore(p)
  }
  return pages
}

/** Runs `step` on both pages, then requires the same readout. */
async function same(pages: readonly [Page, Page], what: string, step?: (p: Page) => Promise<void>) {
  if (step) for (const p of pages) await step(p)
  // legacy fills the slider tracks (--p) every 150 ms, and both charts are redrawn when their box
  // changes size, which a slow computer does late: compare until both have settled
  let want!: Awaited<ReturnType<typeof exReadout>>
  await expect(async () => {
    await pages[0].waitForTimeout(200)
    want = await exReadout(pages[0])
    expect(await exReadout(pages[1]), what).toEqual(want)
  }).toPass({ timeout: 15_000 })
  return want
}

for (const lang of ['en', 'fr'] as const) {
  for (const id of TOPICS) {
    test(`${id}: chart and texts match legacy at 10 sampled points · ${lang}`, async ({
      browser,
      page,
    }) => {
      const pages = await openBoth(browser, page, lang)
      await same(pages, 'picked', (p) => p.locator(`[data-q="${id}"]`).click())
      const { x, y } = AXES[id]
      const xs = samples(x)
      const ys = y ? samples(y) : []
      const seen = new Set<string>()
      for (let i = 0; i < 10; i++) {
        const r = await same(pages, `${x}=${xs[i]}${y ? ` ${y}=${ys[i]}` : ''}`, async (p) => {
          await setExControl(p, x, xs[i]!)
          if (y) await setExControl(p, y, ys[9 - i]!)
        })
        seen.add(r.svg)
      }
      // the samples really moved the chart: ten different pictures
      expect(seen.size).toBe(10)
    })
  }

  test(`other inputs, a fuel outside the seven, and the chart under the pointer · ${lang}`, async ({
    browser,
    page,
  }) => {
    const pages = await openBoth(browser, page, lang)
    // the rain experiment's other sliders move the curves
    await same(pages, 'rain', (p) => p.locator('[data-q="rain"]').click())
    for (const [k, v] of [
      ['ffmc', 72.5],
      ['dmc', 130],
      ['dc', 45],
    ] as const)
      await same(pages, `rain ${k}`, (p) => setExControl(p, k, v))
    // a fuel outside the default seven adds its own line
    await same(pages, 'fuel', (p) => p.locator('[data-q="fuel"]').click())
    for (const f of ['C7', 'O1a', 'M2']) {
      const r = await same(pages, `fuel ${f}`, (p) => setExControl(p, 'fuel', f))
      expect(r.ctls.find((c) => c.label.includes('fuel') || c.input === f)?.input).toBe(f)
    }
    await same(pages, 'fuel bui', (p) => setExControl(p, 'bui', 150))
    // clicking and dragging on the chart moves the marker
    for (const id of ['wind', 'fwi'] as const) {
      await same(pages, id, (p) => p.locator(`[data-q="${id}"]`).click())
      for (const [fx, fy] of [
        [0.3, 0.7],
        [0.8, 0.2],
      ] as const) {
        await same(pages, `${id} click ${fx},${fy}`, async (p) => {
          const b = (await p.locator('#exChart').boundingBox())!
          await p.mouse.move(b.x + b.width * fx, b.y + b.height * fy)
          await p.mouse.down()
          await p.mouse.move(b.x + b.width * (fx + 0.05), b.y + b.height * fy, { steps: 3 })
          await p.mouse.up()
        })
      }
    }
  })

  test(`Sweep runs the x input and puts it back; Season values load the day · ${lang}`, async ({
    browser,
    page,
  }) => {
    // Jul 12 of the default season, so the codes have started
    const pages = await openBoth(browser, page, lang, 102)
    const before = await same(pages, 'start')
    // Sweep: the button turns into Stop, the x input moves, Stop leaves it where it is
    for (const p of pages) await p.locator('#exSweep').click()
    for (const p of pages) await expect(p.locator('#exSweep')).toHaveText(/^■ /)
    await pages[0].waitForTimeout(600)
    for (const p of pages) await p.locator('#exSweep').click()
    for (const p of pages) await expect(p.locator('#exSweep')).toHaveText(before.sweep!)
    // Stop leaves the wind where the sweep had got to (a moment that differs between the pages)
    const stopped = await Promise.all(pages.map((p) => p.locator('#ex_ws').inputValue()))
    await pages[0].waitForTimeout(500)
    expect(await Promise.all(pages.map((p) => p.locator('#ex_ws').inputValue()))).toEqual(stopped)
    // from 20 km/h again, a full sweep ends where it started, on both pages
    for (const p of pages) await setExControl(p, 'ws', 20)
    for (const p of pages) await p.locator('#exSweep').click()
    for (const p of pages)
      await expect(p.locator('#exSweep')).toHaveText(before.sweep!, { timeout: 8000 })
    expect(await same(pages, 'after a full sweep')).toEqual(before)
    // Season values: the selected day's wind, codes and rain, rounded to the sliders' steps
    await same(pages, 'season values', (p) => p.locator('#exLoad').click())
    for (const id of ['dry', 'rain', 'bui', 'fwi'] as const)
      await same(pages, `season values · ${id}`, (p) => p.locator(`[data-q="${id}"]`).click())
    // the stage bar's Sweep button (panel closed) works the same
    for (const p of pages) await p.locator('#pToggle').click()
    for (const p of pages) await expect(p.locator('#qSweep')).toBeVisible()
    for (const p of pages) await p.locator('#qSweep').click()
    for (const p of pages) await expect(p.locator('#qSweep')).toHaveText(/^■ /, { timeout: 2000 })
    for (const p of pages) await p.locator('#qSweep').click()
    for (const p of pages) await expect(p.locator('#qSweep')).toHaveText(before.sweep!)
  })

  test(`Experiments and Sources tabs match legacy · ${lang}`, async ({ browser, page }) => {
    const pages = await openBoth(browser, page, lang)
    const want = await paneBlocks(pages[0], '[data-pane="explore"]')
    expect(want.length).toBeGreaterThan(10)
    expect(await paneBlocks(pages[1], '[data-pane="explore"]')).toEqual(want)
    for (const p of pages) {
      await p.locator('[data-ptab="about-explore"]').click()
      await expect(p.locator('[data-pane="about-explore"] .srcsec h2')).toBeVisible()
    }
    const src = await paneBlocks(pages[0], '[data-pane="about-explore"] .srcsec >> nth=0')
    expect(src.length).toBeGreaterThan(5)
    expect(await paneBlocks(pages[1], '[data-pane="about-explore"] .srcsec >> nth=0')).toEqual(src)
    const links = (p: Page) =>
      p
        .locator('[data-pane="about-explore"] .srcsec >> nth=0')
        .locator('a')
        .evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.textContent]))
    // the two papers the text names now link to NRCan's copies (#58); the rest is as in legacy
    const PAPERS = 'https://ostrnrcan-dostrncan.canada.ca/handle/1845/'
    const all = await links(pages[1])
    const papers = all.filter(([href]) => href!.startsWith(PAPERS))
    expect(papers.map(([href]) => href)).toEqual([PAPERS + '228434', PAPERS + '235421'])
    expect(all.filter((l) => !papers.includes(l))).toEqual(await links(pages[0]))
  })
}
