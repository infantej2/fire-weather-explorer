// Helpers for tests that compare the new app with the legacy page (legacy/index.html).
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { expect, type Page } from '@playwright/test'

const root = fileURLToPath(new URL('..', import.meta.url))

/** file:// URL of the legacy page. */
export const LEGACY_URL = pathToFileURL(root + 'legacy/index.html').href

const FONT_FILES = [
  'pixelify-sans/latin-400.css',
  'pixelify-sans/latin-600.css',
  'ibm-plex-sans/latin-400.css',
  'ibm-plex-sans/latin-500.css',
  'ibm-plex-sans/latin-600.css',
  'ibm-plex-mono/latin-400.css',
  'ibm-plex-mono/latin-500.css',
]

/**
 * The same Fontsource files the new app bundles, as one stylesheet with file:// URLs,
 * so the legacy page renders text with identical fonts and never touches the network.
 */
function fontCss(): string {
  return FONT_FILES.map((f) => {
    const path = root + 'node_modules/@fontsource/' + f
    const dir = pathToFileURL(dirname(path)).href
    return readFileSync(path, 'utf8').replaceAll('url(./files/', `url(${dir}/files/`)
  }).join('\n')
}

/**
 * Opens the legacy page offline: Google Fonts is answered from node_modules and the three.js
 * CDNs are blocked (Season mode does not use them).
 */
export async function openLegacy(page: Page, hash = '#lang=en'): Promise<void> {
  const css = fontCss()
  // later routes win, so the catch-all block goes first
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort())
  await page.route('https://fonts.googleapis.com/**', (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: css }),
  )
  await page.goto(LEGACY_URL + hash)
  await closeGuideIfOpen(page)
}

/** Opens the new app and closes the first-visit guide. */
export async function openApp(page: Page, hash = '#lang=en'): Promise<void> {
  await page.goto('/' + hash)
  await closeGuideIfOpen(page)
}

async function closeGuideIfOpen(page: Page) {
  await expect(page.locator('#guideDlg')).toBeVisible()
  await page.locator('#guideOk').click()
  await expect(page.locator('#guideDlg')).not.toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** The selected day, 0-based, from the header's "day N of 183" (or "jour N sur 183"). */
async function selectedDay(page: Page): Promise<number> {
  const text = (await page.locator('#hdrOf').textContent()) ?? ''
  const m = /(\d+)/.exec(text)
  if (!m) throw new Error(`no day in "${text}"`)
  return Number(m[1]) - 1
}

/** Steps to season day `day` with the arrow keys, as a user would. */
export async function goToDay(page: Page, day: number): Promise<void> {
  const now = await selectedDay(page)
  const key = day > now ? 'ArrowRight' : 'ArrowLeft'
  for (let i = 0; i < Math.abs(day - now); i++) await page.keyboard.press(key)
  expect(await selectedDay(page)).toBe(day)
}

export type SeasonPick = { real: string } | { made: string }

/** Loads a season from the Pick season tab. */
export async function pickSeason(page: Page, s: SeasonPick): Promise<void> {
  await page.locator('[data-ptab="source"]').click()
  const sel = 'real' in s ? `[data-real="${s.real}"]` : `[data-made="${s.made}"]`
  await page.locator(sel).click()
  await expect(page.locator(sel)).toHaveAttribute('aria-pressed', 'true')
}
