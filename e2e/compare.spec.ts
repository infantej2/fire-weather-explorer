// #48 and #56: the old vs new FWI view and shared links, in the browser.
import { expect, test } from '@playwright/test'
import { openMode } from './a11y.ts'
import { closeGuideIfOpen, openApp, pickSeason } from './legacy.ts'

test('old vs new FWI works in all five real seasons, and on the timeline', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await openApp(page)
  await page.locator('[data-view="compare"]').click()
  for (const real of ['on2026', 'fmm2016', 'lyt2021', 'ykn2023', 'jas2024']) {
    await pickSeason(page, { real })
    await expect(page.locator('#cmpNewer')).toHaveText(/^\d+\.\d$/)
    await expect(page.locator('#cmpOlder')).toHaveText(
      ((await page.locator('#hdrFwi').textContent()) ?? '').match(/\d+\.\d/)![0],
    )
    await expect(page.locator('#chart .second')).toBeAttached()
  }
  await pickSeason(page, { made: 'heat' })
  await expect(page.locator('.cmpmsg')).toBeVisible()
  await page.locator('[data-view="floor"]').click()
  await expect(page.locator('#floorView')).toBeVisible()
  await expect(page.locator('#chart .second')).not.toBeAttached()
  expect(errors).toEqual([])
})

test('a copied link opens the same fire in a new window', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({
    baseURL,
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await ctx.newPage()
  await openApp(page)
  await pickSeason(page, { real: 'lyt2021' })
  await openMode(page, 'lab')
  await page.locator('#fuel').selectOption('C7')
  await page.keyboard.press('Escape')
  await page.locator('#shareBtn').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.linknotice')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('src=real~lyt2021')
  const read = async (p: typeof page) => [
    await p.locator('#oRos').textContent(),
    await p.locator('#oHfi').textContent(),
    await p.locator('#hdrDate').textContent(),
  ]
  const want = await read(page)
  const other = await (await browser.newContext({ baseURL })).newPage()
  await other.goto(link)
  await closeGuideIfOpen(other)
  await expect(other.locator('#fuel')).toHaveValue('C7')
  expect(await read(other)).toEqual(want)
  // the page goes back to its short address
  expect(new URL(other.url()).hash).toBe('#mode=lab&lang=en')
})

test('without clipboard access the link is shown to copy by hand', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await openApp(page)
  await page.locator('#shareBtn').click()
  await expect(page.locator('.linknotice input')).toHaveValue(
    /#mode=season&lang=en&src=real~on2026/,
  )
  await page.locator('.linknotice button').click()
  await expect(page.locator('.linknotice')).not.toBeAttached()
})
