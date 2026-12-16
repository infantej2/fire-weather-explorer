// Season mode interactions: the timeline, brushes, undo and reset, live weather, glossary tips.
import { expect, test } from '@playwright/test'
import { openApp } from './legacy.ts'

test.beforeEach(async ({ page }) => {
  await openApp(page)
})

test('clicking the timeline selects a day and the dock buttons switch the chart', async ({
  page,
}) => {
  const chart = page.locator('#chart')
  const box = (await chart.boundingBox())!
  // the chart's day columns start 58 px in (of a viewBox as wide as the element)
  await chart.click({ position: { x: 58 + ((box.width - 68) * 10.5) / 183, y: box.height / 2 } })
  await expect(page.locator('#hdrDate')).toHaveText('Apr 11')
  await expect(page.locator('#hdrFwi')).toHaveText('Codes not started')

  await page.locator('[data-metric="dc"]').click()
  await expect(page.locator('[data-metric="dc"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(chart.locator('text', { hasText: /^DC$/ })).toHaveCount(1)
})

test('hovering the chart shows the day in a tooltip', async ({ page }) => {
  const box = (await page.locator('#chart').boundingBox())!
  await page.mouse.move(box.x + 58 + ((box.width - 68) * 102.5) / 183, box.y + box.height / 2)
  await expect(page.locator('#tip')).toBeVisible()
  await expect(page.locator('#tip')).toContainText('Jul 12')
  await expect(page.locator('#tip')).toContainText('FWI 23.3')
})

test('a brush paints days, undo takes it back, reset puts the season back', async ({ page }) => {
  await page.locator('[data-ptab="weather"]').click()
  await page.locator('[data-brush="soak"]').click()
  await expect(page.locator('#paintBar')).toBeVisible()
  await expect(page.locator('#paintMsg')).toHaveText(
    'Brush: 10 mm rain. Click or drag across days on the timeline.',
  )
  // paint the selected day (Jul 12, day 103)
  const strip = page.locator('#strip')
  const box = (await strip.boundingBox())!
  await strip.click({ position: { x: 58 + ((box.width - 68) * 102.5) / 183, y: box.height / 2 } })
  await expect(page.locator('#floorWx')).toContainText('10 mm')
  await expect(page.locator('#srcText')).toHaveText('Northwestern Ontario 2026 · edited')
  await expect(page.locator('#resetEdits')).toBeVisible()
  await expect(page.locator('#hdrOf')).toBeHidden()
  await expect(page.locator('#story')).toContainText('10 mm of rain.')
  await expect(page.locator('#story')).toContainText('Your last change moved this day')

  await page.locator('#paintDone').click()
  await expect(page.locator('#paintBar')).toBeHidden()
  await page.locator('#undo').click()
  await expect(page.locator('#floorWx')).toHaveText('33.5°C  40% RH  10.8 km/h  1.7 mm')
  await expect(page.locator('#undo')).toBeDisabled()

  await page.locator('#t').fill('5')
  await expect(page.locator('#to')).toHaveText('5 °C')
  await page.locator('#resetEdits').click()
  await expect(page.locator('#floorWx')).toHaveText('33.5°C  40% RH  10.8 km/h  1.7 mm')
  await expect(page.locator('#srcText')).toHaveText('Northwestern Ontario 2026')
  await expect(page.locator('#hdrOf')).toBeVisible()
})

test('typical seasons load and roll', async ({ page }) => {
  await page.locator('#typPlace').selectOption('ykn')
  await page.locator('#typLoad').click()
  await expect(page.locator('#srcText')).toHaveText('Typical Yellowknife, NT #1')
  await page.locator('#typRoll').click()
  await expect(page.locator('#srcText')).toHaveText('Typical Yellowknife, NT #2')
  await expect(page.locator('#srcKind')).toHaveText('TYPICAL')
})

test('live weather shows a network error when Open-Meteo cannot be reached', async ({ page }) => {
  await page.route('https://*.open-meteo.com/**', (r) => r.abort())
  await page.locator('#liveQ').fill('Kelowna')
  await page.locator('#liveFind').click()
  await expect(page.locator('#liveMsg')).toHaveText(/couldn't reach the live weather service/)
  await expect(page.locator('#liveMsg')).toHaveClass(/bad/)
})

test('live weather loads a searched place and adds it to the list', async ({ page }) => {
  await page.route('https://geocoding-api.open-meteo.com/**', (r) =>
    r.fulfill({
      json: {
        results: [
          {
            id: 5,
            name: 'Kelowna',
            admin1: 'British Columbia',
            country_code: 'CA',
            latitude: 49.88,
            longitude: -119.49,
            elevation: 344,
          },
        ],
      },
    }),
  )
  await page.route('https://archive-api.open-meteo.com/**', (r) => {
    const n = 185 * 24
    r.fulfill({
      json: {
        hourly: {
          time: Array(n).fill(0),
          temperature_2m: Array(n).fill(22),
          relative_humidity_2m: Array(n).fill(35),
          wind_speed_10m: Array(n).fill(12),
          precipitation: Array(n).fill(0),
        },
      },
    })
  })
  await page.locator('#liveQ').fill('Kelowna')
  await page.locator('#liveQ').press('Enter')
  await expect(page.locator('#livePlace')).toHaveText('Kelowna, British Columbia, CA')
  await page.locator('#liveYear').selectOption('2021')
  await page.locator('#liveLoad').click()
  await expect(page.locator('#srcText')).toHaveText('Kelowna, British Columbia 2021')
  await expect(page.locator('[data-real="live_5_2021"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#hdrDate')).toHaveText('Jun 30')
  await expect(page.locator('#liveMsg')).toHaveText(
    "Loaded. It's also in the list above for this visit.",
  )
})

test('glossary terms show their definition on hover', async ({ page }) => {
  await page.locator('#hdrFwi').hover()
  await expect(page.locator('#tip')).toBeVisible()
  await expect(page.locator('#tip')).toContainText('Fire Weather Index (FWI)')
})

test('the Sources tab has the method, glossary and About block', async ({ page }) => {
  await page.locator('[data-ptab="about-season"]').click()
  const pane = page.locator('[data-pane="about-season"]')
  await expect(pane.locator('h2')).toHaveText('Sources and method: Season')
  await expect(pane.locator('dl.gloss dt')).toHaveCount(40)
  await expect(pane).toContainText('About this page')
})
