// Issue #11: every control is reachable by keyboard, shows where focus is, and works from the
// keyboard; the views that are dragged with a pointer (map, Fire lab hillside) have keys too.
import { expect, test, type Page } from '@playwright/test'
import { BREAKPOINTS, MODES, openMode, openTab, panelTabs } from './a11y.ts'
import { openApp } from './legacy.ts'
import { diffRatio, freezeAnimation, FRAME_T0, settle } from './shots.ts'

// anything a pointer can operate: native controls, ARIA widgets and focusable views
const CONTROLS =
  'button, input, select, textarea, a[href], summary, [tabindex], [role="button"], [role="tab"], [role="slider"], [role="option"], [role="checkbox"], [role="switch"]'

/** Marks every visible, enabled control with data-k and returns how many there are. */
const markControls = (page: Page) =>
  page.evaluate((sel) => {
    let n = 0
    for (const e of document.querySelectorAll(sel)) {
      e.removeAttribute('data-k')
      const b = e.getBoundingClientRect()
      const off =
        b.width === 0 ||
        b.height === 0 ||
        getComputedStyle(e).visibility === 'hidden' ||
        (e as HTMLButtonElement).disabled ||
        e.closest('[hidden], [inert], dialog:not([open])')
      if (!off) e.setAttribute('data-k', String(n++))
    }
    return n
  }, CONTROLS)

/**
 * Presses Tab from the top of the page until focus comes round again, and returns the marked
 * controls reached, plus any that showed no focus indicator.
 */
async function tabThrough(page: Page, n: number) {
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    window.scrollTo(0, 0)
  })
  const reached = new Set<string>()
  const noRing: string[] = []
  let first: string | null = null
  for (let i = 0; i < n * 2 + 30; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null
      if (!e || e === document.body) return null
      const s = getComputedStyle(e)
      const ring =
        (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'
      return { k: e.getAttribute('data-k'), id: e.id || e.tagName + '.' + e.className, ring }
    })
    if (!f) continue
    const key = f.k ?? f.id
    if (key === first) break
    first ??= key
    if (f.k !== null) reached.add(f.k)
    if (!f.ring) noRing.push(f.id)
  }
  return { reached, noRing }
}

for (const bp of BREAKPOINTS)
  test(`every control is reachable by Tab and shows focus · ${bp.name}`, async ({
    browser,
  }, info) => {
    test.setTimeout(300_000)
    const ctx = await browser.newContext({
      viewport: { width: bp.width, height: bp.height },
      baseURL: info.project.use.baseURL,
    })
    const page = await ctx.newPage()
    await openApp(page)
    const missed: string[] = []
    const rings: string[] = []
    let total = 0
    for (const mode of MODES) {
      await openMode(page, mode)
      for (const state of ['open', 'closed'] as const) {
        const tabs = state === 'open' ? await panelTabs(page) : ['']
        // Season again, with the old vs new FWI view on the stage (#48)
        if (mode === 'season' && state === 'open') tabs.push('compare')
        if (state === 'closed') await page.locator('#pToggle').click()
        for (const tab of tabs) {
          const compare = tab === 'compare'
          if (compare) {
            await page.locator('[data-view="compare"]').click()
            await expect(page.locator('#cmpNewer')).toBeVisible()
          } else if (tab) await openTab(page, tab)
          await page.waitForTimeout(300)
          const n = await markControls(page)
          const { reached, noRing } = await tabThrough(page, n)
          total += n
          for (let k = 0; k < n; k++)
            if (!reached.has(String(k))) {
              const id = await page
                .locator(`[data-k="${k}"]`)
                .evaluate((e) => e.id || e.tagName + '.' + e.className)
              missed.push(`${mode}/${tab || 'panel closed'}: ${id}`)
            }
          for (const r of noRing) rings.push(`${mode}/${tab || 'panel closed'}: ${r}`)
          if (compare) await page.locator('[data-view="floor"]').click()
        }
        if (state === 'closed') await page.locator('#pToggle').click()
      }
    }
    console.log(`${bp.name}: ${total} controls checked`)
    expect(missed, 'controls Tab never reached').toEqual([])
    expect([...new Set(rings)], 'focused controls with no visible focus indicator').toEqual([])
    await ctx.close()
  })

test('the keyboard works the controls', async ({ page }) => {
  await openApp(page)
  // a mode button: Enter switches mode
  await page.locator('[data-mode="lab"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-mode="lab"]')).toHaveAttribute('aria-selected', 'true')
  await page.locator('#guideOk').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#guideDlg')).not.toBeVisible()
  // a slider (slope): arrows step it
  const slope = page.locator('#ps')
  const v0 = Number(await slope.inputValue())
  await slope.focus()
  await page.keyboard.press('ArrowRight')
  expect(Number(await slope.inputValue())).toBeGreaterThan(v0)
  // a select: arrows change it
  const fuel = page.locator('#fuel')
  const f0 = await fuel.inputValue()
  await fuel.focus()
  await page.keyboard.press('ArrowDown')
  expect(await fuel.inputValue()).not.toBe(f0)
  // a panel tab and the panel toggle: Enter
  const tabs = await panelTabs(page)
  await page.locator(`[data-ptab="${tabs[1]}"]`).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator(`[data-ptab="${tabs[1]}"]`)).toHaveAttribute('aria-selected', 'true')
  await page.locator('#pToggle').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#pToggle')).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('Enter')
  await expect(page.locator('#pToggle')).toHaveAttribute('aria-expanded', 'true')
  // Season: Space plays and pauses; the arrow keys step the day
  await openMode(page, 'season', false)
  const day = await page.locator('#hdrDate').textContent()
  await page.locator('#play').focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#play')).toContainText(/Pause/)
  await page.keyboard.press('Space')
  await expect(page.locator('#play')).not.toContainText(/Pause/)
  await page.locator('#hdrDate').click()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#hdrDate')).not.toHaveText(day!)
  // What drives what: a question button picks the experiment
  await openMode(page, 'explore')
  await page.locator('[data-q="rain"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-q="rain"]')).toHaveAttribute('aria-pressed', 'true')
})

/** Draws frames on the frozen clock and screenshots a view. */
async function viewShot(page: Page, sel: string) {
  await page.evaluate(() => (window as unknown as { __frames: (n: number) => void }).__frames(6))
  return page.locator(sel).screenshot()
}

test('arrow keys pan the map and turn the Fire lab hillside', async ({ browser }, info) => {
  // the map's data can take a while to unpack on a busy machine
  test.setTimeout(120_000)
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    baseURL: info.project.use.baseURL,
  })
  const page = await ctx.newPage()
  await page.addInitScript(freezeAnimation, FRAME_T0)
  await openApp(page)
  for (const [mode, view, keys] of [
    ['map', '#mapFx', ['ArrowRight', 'ArrowDown', '+']],
    ['lab', '#labCanvas', ['ArrowLeft', 'ArrowUp', '-']],
  ] as const) {
    await openMode(page, mode)
    await settle(page, 30)
    const sel = mode === 'map' ? '#mapView' : view
    const date = await page.locator('#hdrDate').textContent()
    const a = await viewShot(page, sel)
    const still = await viewShot(page, sel)
    await page.locator(view).focus()
    // the view takes focus from the keyboard: it is in the Tab order
    expect(await page.locator(view).evaluate((e) => (e as HTMLElement).tabIndex)).toBe(0)
    for (const k of keys) {
      const before = await viewShot(page, sel)
      await page.keyboard.press(k)
      await page.waitForTimeout(100)
      const after = await viewShot(page, sel)
      const moved = (await diffRatio(page, before, after)).ratio
      console.log(`${mode} ${k}: ${(moved * 100).toFixed(1)}% of the view changed`)
      expect(moved, `${mode}: ${k} moves the view`).toBeGreaterThan(0.05)
    }
    // without a key, two frames are near enough alike: the change above is the key's
    expect((await diffRatio(page, a, still)).ratio).toBeLessThan(0.05)
    // the arrows didn't also step the day (← and → step days when the view isn't focused)
    expect(await page.locator('#hdrDate').textContent()).toBe(date)
  }
  await ctx.close()
})
