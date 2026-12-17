// #53: nothing in the header overlaps while a day is edited.
import { expect, test } from '@playwright/test'
import { BREAKPOINTS, openTab } from './a11y.ts'
import { openApp } from './legacy.ts'

const SIZES = [...BREAKPOINTS, { name: 'small phone', width: 360, height: 760 }]

for (const size of SIZES)
  for (const lang of ['en', 'fr'] as const)
    test(`the header holds while a day is edited · ${size.name} · ${lang}`, async ({ page }) => {
      await page.setViewportSize(size)
      await openApp(page, `#lang=${lang}`)
      await openTab(page, 'weather')
      await page.locator('[data-pane="weather"] input[type="range"]').first().focus()
      await page.keyboard.press('ArrowRight')
      await expect(page.locator('#resetEdits')).toBeVisible()
      const overlaps = await page.evaluate(() => {
        const parts = ['#prev', '#hdrDate', '#resetEdits', '#next', '#play', '#hdrFwi']
        const box = parts.map((s) => document.querySelector(s)!.getBoundingClientRect())
        return parts.flatMap((a, i) =>
          parts.slice(i + 1).flatMap((b, j) => {
            const [p, q] = [box[i]!, box[i + 1 + j]!]
            const w = Math.min(p.right, q.right) - Math.max(p.left, q.left)
            const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top)
            return w > 1 && h > 1 ? [`${a} and ${b} by ${w.toFixed(0)}×${h.toFixed(0)}`] : []
          }),
        )
      })
      expect(overlaps).toEqual([])
      // the play button keeps its name when only its symbol shows
      await expect(page.locator('#play')).toHaveAccessibleName(/\p{L}/u)
      await page.locator('#resetEdits').click()
      await expect(page.locator('#resetEdits')).toBeHidden()
    })
