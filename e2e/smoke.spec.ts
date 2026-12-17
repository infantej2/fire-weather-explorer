import { expect, test, type Page } from '@playwright/test'

const MODES = ['season', 'lab', 'explore', 'map', 'danger'] as const

/** Collects console errors and uncaught exceptions for the whole test. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}

/** The guide opens by itself on the first visit to each mode: close it. */
async function closeGuide(page: Page) {
  await expect(page.locator('#guideDlg')).toBeVisible()
  await page.locator('#guideOk').click()
  await expect(page.locator('#guideDlg')).not.toBeVisible()
}

test('app loads with no console errors', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  // the plain text of index.html has the same heading, so wait for the app to replace it
  await expect(page.locator('#intro')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fire Weather Explorer')
  expect(errors).toEqual([])
})

test('without JavaScript the page still says what it is', async ({ browser }, info) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: info.project.use.baseURL,
  })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.locator('#intro')).toContainText('learning tool about wildfire danger')
  await expect(page.locator('#intro [lang="fr"]').first()).toContainText('outil d’apprentissage')
  // toContainText skips <noscript>, so look at the line itself
  await expect(page.locator('#intro noscript p')).toBeVisible()
  await context.close()
})

test('the guide opens by itself once per mode', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#guideDlg')).toBeVisible()
  await closeGuide(page)
  await page.reload()
  await expect(page.locator('#guideDlg')).not.toBeVisible()
  await page.locator('#helpBtn').click()
  await expect(page.locator('#guideDlg')).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  for (const lang of ['en', 'fr'] as const) {
    test(`switches all five modes · ${scheme} theme · ${lang}`, async ({ page }) => {
      // about 7 s, but drawing the 3D view without a graphics card can freeze for a while
      test.setTimeout(120_000)
      const errors = watchErrors(page)
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(`/#lang=${lang}`)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('h1')).toHaveText(
        lang === 'en' ? 'Fire Weather Explorer' : 'Explorateur Forêt-Météo',
      )
      // the theme really applies: the page background follows the colour scheme
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      expect(bg).toBe(scheme === 'light' ? 'rgb(214, 221, 214)' : 'rgb(15, 19, 22)')

      await closeGuide(page) // first visit to Season
      for (const m of MODES) {
        await page.locator(`[data-mode="${m}"]`).click()
        if (m !== 'season') await closeGuide(page)
        await expect(page.locator(`[data-mode="${m}"]`)).toHaveAttribute('aria-selected', 'true')
        await expect(page).toHaveURL(new RegExp(`#mode=${m}&lang=${lang}$`))
        await expect(page.locator('[data-ptab]').first()).toBeVisible()
        await expect(page.locator('.dock')).toBeVisible({ visible: m === 'season' })
      }

      // and switch language from the header
      await page.locator('#langBtn').click()
      await expect(page.locator('#guideDlg')).not.toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'en' ? 'fr' : 'en')
      expect(errors).toEqual([])
    })
  }
}
