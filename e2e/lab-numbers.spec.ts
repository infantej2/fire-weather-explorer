// Issue #8: for five fixed fuel and weather cases, spread rate, intensity, fire type and ellipse
// size match legacy. Both pages are driven through their own UI (pick the season and day in
// Season mode, switch to Fire lab, move the setup controls) and every displayed value is read
// back as text and compared for exact equality, in English and French.
import { expect, test, type Page } from '@playwright/test'
import { LAB_CASES, setUpCase } from './lab.ts'
import { openApp, openLegacy, setControl } from './legacy.ts'

// these tests drive two pages step by step; on shared CI runners, next to the WebGL tests in
// other workers, they can need more than the default 30 s
test.describe.configure({ timeout: 120_000 })

/** Everything Fire lab shows for the current setup: outputs, labels, header and Compare fuels. */
async function readout(page: Page) {
  // textContent, not innerText, so non-breaking spaces count
  const text = async (sel: string) => (await page.locator(sel).textContent()) ?? ''
  const ids = ['oRos', 'oHfi', 'oFt', 'oSize', 'labClock', 'labScale', 'labTagT']
  const outputs = Object.fromEntries(
    await Promise.all(ids.map(async (id) => [id, await text('#' + id)])),
  )
  await page.locator('[data-ptab="fire"]').click()
  const labelIds = ['pso', 'wdo', 'eto', 'lwso', 'lffmco', 'lbuio', 'srcWs', 'srcFfmc', 'srcBui']
  const labels = Object.fromEntries(
    await Promise.all(labelIds.map(async (id) => [id, await text('#' + id)])),
  )
  const header = {
    date: await text('#hdrDate'),
    fwi: await text('#hdrFwi'),
    dayLabel: await text('#dayLbl'),
    ofHidden: await page.locator('#hdrOf').isHidden(),
    reset: await page.locator('#resetEdits').isVisible(),
    resetTitle: await page.locator('#resetEdits').getAttribute('title'),
    useDay: await page.locator('#useDay').isDisabled(),
  }
  await page.locator('[data-ptab="fuels"]').click()
  const fuels = {
    text: await text('#fuelList'),
    on: await page.locator('#fuelList .fuelrow.on').getAttribute('data-fuel'),
    bars: await page
      .locator('#fuelList .bar i')
      .evaluateAll((els) =>
        els.map((e) => [(e as HTMLElement).style.width, (e as HTMLElement).style.background]),
      ),
  }
  return { outputs, labels, header, fuels }
}

for (const lang of ['en', 'fr'] as const) {
  for (const c of LAB_CASES) {
    test(`Fire lab numbers match legacy · ${c.name} · ${lang}`, async ({ browser, page }) => {
      const legacyContext = await browser.newContext()
      const legacy = await legacyContext.newPage()
      await openLegacy(legacy, `#lang=${lang}`)
      await openApp(page, `#lang=${lang}`)
      for (const p of [legacy, page]) await setUpCase(p, c)
      const want = await readout(legacy)
      const got = await readout(page)
      expect(got).toEqual(want)
      console.log(`${c.name} ${lang}: ${Object.values(want.outputs).join(' | ')}`)
      // the case really drove the setup: the time label shows its elapsed time, the fuel is selected
      const et = c.controls.find(([id]) => id === 'et')![1]
      expect(want.labels.eto).toBe(`${et} min`)
      const fuel = c.controls.find(([id]) => id === 'fuel')?.[1] ?? 'C2'
      expect(want.fuels.on).toBe(fuel)
      expect(want.fuels.bars).toHaveLength(15)

      // the header's reset link puts back the day's wind, FFMC and BUI on both pages
      expect(await page.locator('#resetEdits').isVisible()).toBe(want.header.reset)
      if (want.header.reset) {
        for (const p of [legacy, page]) await p.locator('#resetEdits').click()
        const after = await readout(legacy)
        expect(after.header.reset).toBe(false)
        expect(await readout(page)).toEqual(after)
      }
      await legacyContext.close()
    })
  }
}

test('with the panel closed, the quick bar sets the time and runs Watch it grow, as legacy', async ({
  browser,
  page,
}) => {
  const legacyContext = await browser.newContext()
  const legacy = await legacyContext.newPage()
  await openLegacy(legacy)
  await openApp(page)
  const read = async (p: Page) => ({
    qEto: await p.locator('#qEto').textContent(),
    clock: await p.locator('#labClock').textContent(),
    grow: await p.locator('#qGrow').textContent(),
    // the bar sits just above the outputs (legacy syncUI runs every 150 ms)
    bottom: await p.locator('#labQuick').evaluate((e) => getComputedStyle(e).bottom),
  })
  for (const p of [legacy, page]) {
    await setUpCase(p, LAB_CASES[0]!)
    await p.locator('#pToggle').click()
    await expect(p.locator('#labQuick')).toBeVisible()
    await setControl(p, 'qEt', 30)
    await p.waitForTimeout(300)
  }
  const want = await read(legacy)
  expect(want.qEto).toBe('30 min')
  expect(await read(page)).toEqual(want)
  for (const p of [legacy, page]) {
    await p.locator('#qGrow').click()
    await expect(p.locator('#qGrow')).toHaveText('❚❚ Pause')
    await p.locator('#qGrow').click()
    await expect(p.locator('#qGrow')).toHaveText('▶ Watch it grow')
  }
  await legacyContext.close()
})
