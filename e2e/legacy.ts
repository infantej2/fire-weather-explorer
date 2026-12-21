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
 * The two three.js scripts the legacy page loads from CDNs, answered with the same files from
 * the pinned npm package. They match the page's integrity hashes, so the browser runs them.
 */
const THREE_FILES: [RegExp, string][] = [
  [/\/three\.js\/r128\/three\.min\.js$/, 'node_modules/three/build/three.min.js'],
  [
    /\/three@0\.128\.0\/examples\/js\/controls\/OrbitControls\.js$/,
    'node_modules/three/examples/js/controls/OrbitControls.js',
  ],
]

/**
 * Opens the legacy page offline: Google Fonts and the three.js CDNs are answered from
 * node_modules, and every other outside request is blocked.
 */
export async function openLegacy(page: Page, hash = '#lang=en'): Promise<void> {
  const css = fontCss()
  // later routes win, so the catch-all block goes first
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort())
  await page.route('https://fonts.googleapis.com/**', (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: css }),
  )
  for (const [url, file] of THREE_FILES) {
    const body = readFileSync(root + file)
    await page.route(url, (r) =>
      r.fulfill({
        status: 200,
        contentType: 'text/javascript',
        body,
        headers: { 'access-control-allow-origin': '*' },
      }),
    )
  }
  await page.goto(LEGACY_URL + hash)
  await closeGuideIfOpen(page)
  await giveNewWords(page)
}

/**
 * Words the app changed on purpose (#65, #70), as on the legacy page and now. The open legacy page gets
 * the new ones, so the comparisons still measure numbers, layout and drawing. The file is not touched.
 */
const NEW_WORDS: [selector: string, was: string, now: string][] = [
  ['#play', 'Play days', 'Run days'],
  ['#mapPlay', 'Play', 'Run'],
  ['h1', 'Terrain de jeu', 'Explorateur'],
  ['h1', 'Playground', 'Explorer'],
  ['[data-pane]', 'Press Play under the map', 'Press Run under the map'],
  ['[data-pane]', 'Speed is next to Play under', 'Speed is next to Run under'],
  ['[data-pane] h2', 'Playback', 'Time-lapse'],
  ['[data-pane]', 'This is a replay of detections, not', 'This shows past detections. It is not'],
  // foliar moisture uses the loaded season's site and day, not a fixed site (#70)
  [
    '[data-pane]',
    'for a boreal site at 55° N, 115° W and 600 m.',
    "for the loaded season's place and elevation, on the day you pick.",
  ],
  [
    '[data-pane]',
    'uses a boreal site at 55° N, 115° W, 600 m.',
    "uses the loaded season's place and the day you pick.",
  ],
  [
    '[data-pane]',
    'pour un site boréal à 55° N, 115° O et 600 m.',
    'pour le lieu et l’altitude de la saison chargée, au jour choisi.',
  ],
  [
    '[data-pane]',
    'pour un site boréal à 55° N, 115° O, 600 m.',
    'pour le lieu de la saison chargée et le jour choisi.',
  ],
]

async function giveNewWords(page: Page) {
  await page.evaluate((words) => {
    for (const [sel, was, now] of words)
      for (const e of document.querySelectorAll(sel)) {
        const texts = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
        while (texts.nextNode()) {
          const n = texts.currentNode
          n.textContent = n.textContent!.replace(was, now)
        }
      }
  }, NEW_WORDS)
}

/** Opens the new app and closes the first-visit guide. */
export async function openApp(page: Page, hash = '#lang=en'): Promise<void> {
  await page.goto('/' + hash)
  await closeGuideIfOpen(page)
}

export async function closeGuideIfOpen(page: Page) {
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

/** Switches to Fire lab with the header's mode button and closes its first-visit guide. */
export async function openLab(page: Page): Promise<void> {
  await page.locator('[data-mode="lab"]').click()
  await closeGuideIfOpen(page)
  await expect(page.locator('#labView')).toBeVisible()
}

/**
 * Sets a range or select in the panel as a user would: a new value, then the input event the
 * page listens to (React and the legacy code both react to it).
 */
export async function setControl(page: Page, id: string, value: number | string): Promise<void> {
  await page.locator('#' + id).evaluate((el, v) => {
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, String(v))
    el.dispatchEvent(
      new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    )
  }, value)
}
