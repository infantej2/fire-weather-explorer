// #44: the "What would happen?" exercises, in the browser.
import { expect, test } from '@playwright/test'
import { openMode, openTab } from './a11y.ts'
import { openApp } from './legacy.ts'

for (const lang of ['en', 'fr'] as const)
  test(`both exercises run from a guess to the last question · ${lang}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openApp(page, `#lang=${lang}`)
    for (const mode of ['season', 'lab'] as const) {
      if (mode === 'lab') await openMode(page, 'lab')
      await openTab(page, `try-${mode}`)
      const asked = new Set<string>()
      for (let i = 0; i < 5; i++) {
        asked.add((await page.locator('#tryAsk').textContent())!)
        await expect(page.locator('[data-right]')).toHaveCount(0)
        await page.locator('[data-try="0"]').click()
        await expect(page.locator('[data-right]')).toHaveCount(1)
        await expect(page.locator('.tryanswer')).toBeVisible()
        await page.locator('#tryNext').click()
      }
      expect(asked.size).toBe(5)
    }
    expect(errors).toEqual([])
  })

test('the Fire lab picture shows the answer, and the setup comes back after', async ({ page }) => {
  await openApp(page)
  await openMode(page, 'lab')
  await page.locator('#fuel').selectOption('S2')
  const mine = await page.locator('#oRos').textContent()
  await openTab(page, 'try-lab')
  const before = await page.locator('#oRos').textContent()
  expect(before).not.toBe(mine)
  await page.keyboard.press('Tab')
  await page.locator('[data-try="2"]').focus()
  await page.keyboard.press('Enter')
  const shown = await page.locator('.tryanswer dd span').allTextContents()
  expect(shown[0]).toBe(before)
  await expect(page.locator('#oRos')).toHaveText(shown[1]!)
  await openTab(page, 'fire')
  await expect(page.locator('#fuel')).toHaveValue('S2')
  await expect(page.locator('#oRos')).toHaveText(mine!)
})
