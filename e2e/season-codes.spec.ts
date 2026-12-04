// Issue #7, check 1: for three fixed days in two seasons, the displayed codes match legacy exactly.
// Both pages are driven through their own UI (pick the season, step with the arrow keys) and
// every displayed value is read back as text.
import { expect, test, type Page } from '@playwright/test'
import { goToDay, openApp, openLegacy, pickSeason, type SeasonPick } from './legacy.ts'

// these tests drive two pages step by step; on shared CI runners, next to the WebGL tests in
// other workers, they can need more than the default 30 s
test.describe.configure({ timeout: 120_000 })

interface Case {
  name: string
  season: SeasonPick
  /** The first day is before the season's start-up day, so codes have not started */
  days: [number, number, number]
}

const CASES: Case[] = [
  // Northwestern Ontario 2026: codes start May 27 (day 56); the app opens on Jul 12 (day 102)
  { name: 'real on2026', season: { real: 'on2026' }, days: [20, 102, 160] },
  // June heat wave: invented season, heat wave from day 64, a soaking on day 75
  { name: 'invented heat', season: { made: 'heat' }, days: [5, 70, 76] },
]

/** Every value Season mode shows for the selected day: header, scene labels, Codes, Edit day and Pick season text. */
async function readout(page: Page) {
  const text = (sel: string) => page.locator(sel).innerText()
  const header = {
    date: await text('#hdrDate'),
    fwi: await text('#hdrFwi'),
    weather: await text('#floorWx'),
    ffmc: await text('#hl1'),
    dmc: await text('#hl2'),
    dc: await text('#hl3'),
  }
  await page.locator('[data-ptab="codes"]').click()
  const codes = {
    spark: await text('#codesSpark'),
    burn: await text('#codesBurn'),
    all: await text('#codesAll'),
  }
  await page.locator('[data-ptab="weather"]').click()
  const day = { title: await text('#wxTitle'), story: await text('#story') }
  await page.locator('[data-ptab="source"]').click()
  const source = { chip: await text('#srcChip'), now: await text('#srcNow') }
  return { header, codes, day, source }
}

for (const lang of ['en', 'fr'] as const) {
  for (const c of CASES) {
    test(`codes match legacy · ${c.name} · ${lang}`, async ({ browser, page }) => {
      const legacyContext = await browser.newContext()
      const legacy = await legacyContext.newPage()
      await openLegacy(legacy, `#lang=${lang}`)
      await openApp(page, `#lang=${lang}`)

      for (const p of [legacy, page]) await pickSeason(p, c.season)
      for (const [n, day] of c.days.entries()) {
        await goToDay(legacy, day)
        await goToDay(page, day)
        const want = await readout(legacy)
        const got = await readout(page)
        expect(got, `day ${day}`).toEqual(want)
        // the first day is before start-up; the others have codes
        const notStarted = lang === 'en' ? 'Codes not started' : 'Indices en attente'
        if (n === 0) expect(want.header.fwi).toBe(notStarted)
        else expect(want.header.fwi).not.toBe(notStarted)
      }
      await legacyContext.close()
    })
  }
}
