// #50: the 10-minute lesson, from its first step to its last, in the browser.
import { expect, test } from '@playwright/test'
import { openTab } from './a11y.ts'
import { openApp } from './legacy.ts'

for (const lang of ['en', 'fr'] as const)
  test(`the lesson runs with the keyboard from start to finish · ${lang}`, async ({ page }) => {
    // about 4 s, but drawing the 3D view without a graphics card can freeze for a while
    test.setTimeout(120_000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openApp(page, `#lang=${lang}`)
    await page.locator('#helpBtn').click()
    await page.locator('#guideLesson').focus()
    await page.keyboard.press('Enter')
    const next = async () => {
      await page.locator('#lessonNext').focus()
      await page.keyboard.press('Enter')
    }
    const picked = page.locator('.lessonopt[aria-pressed="true"]')

    // 1: the number in the text, the button and the header are the same
    await expect(page.locator('.lesson h2')).toBeFocused()
    const first = (await picked.locator('b').textContent())!
    await expect(page.locator('.lesson > p').nth(1)).toContainText(first)
    await expect(page.locator('.fwipill')).toContainText(first)
    await page.locator('.lessonopt').nth(1).click()
    await expect(page.locator('.fwipill')).toContainText((await picked.locator('b').textContent())!)

    // 2: a layer shows on the timeline
    await next()
    await page.locator('.lessonopt').nth(2).click()
    await expect(page.locator('[data-metric="dc"]')).toHaveAttribute('aria-pressed', 'true')

    // 3: nothing to press
    await next()
    await expect(page.locator('.lessonlist')).toHaveCount(2)

    // 4: the question is asked in Fire lab, whose own guide stays closed
    await next()
    await expect(page.locator('#guideDlg')).not.toBeVisible()
    await page.locator('[data-try="2"]').click()
    await expect(page.locator('.tryanswer')).toBeVisible()

    // 5: both nights are in the chart beside them
    await next()
    await expect(picked).toHaveCount(1)
    for (const i of [0, 1]) {
      await page.locator('.lessonopt').nth(i).click()
      const late = (await page.locator('#cmpNewer').textContent())!
      await expect(page.locator('.lessonopt').nth(i).locator('b')).toContainText(late)
    }

    await next()
    await expect(page.locator('.lesson')).toHaveCount(0)
    await expect(page.locator('[data-ptab="source"]')).toBeFocused()
    expect(errors).toEqual([])
  })

test('the user gets their own season back, also from the Try it tab', async ({ page }) => {
  // as above: the 3D view can freeze for a while without a graphics card
  test.setTimeout(120_000)
  await openApp(page)
  await page.locator('[data-real="lyt2021"]').first().click()
  await page.locator('#next').click()
  const date = (await page.locator('#hdrDate').textContent())!
  const fwi = (await page.locator('.fwipill').textContent())!
  await openTab(page, 'try-season')
  await page.locator('#tryLesson').click()
  await expect(page.locator('.lesson')).toBeVisible()
  await page.locator('.lessonsteps button').nth(3).click()
  await expect(page.locator('.lesson[data-step="3"]')).toBeVisible()
  await page.locator('#lessonLeave').click()
  await openTab(page, 'source')
  await expect(page.locator('#hdrDate')).toHaveText(date)
  await expect(page.locator('.fwipill')).toHaveText(fwi)
})
