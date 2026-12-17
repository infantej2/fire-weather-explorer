// Issue #11: no serious or critical axe findings, in every mode and panel tab, at the three
// breakpoints, light and dark, English and French; also with the panel closed, with the first-visit
// guide open and with a fire's card open on the map.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { BREAKPOINTS, MODES, openMode, openTab, panelTabs, settled } from './a11y.ts'

/**
 * Rules whose findings are tracked elsewhere, with the issue that fixes them. They are still
 * scanned and printed, but don't fail the test until their issue lands. Empty since #32.
 */
const TRACKED: Record<string, string> = {}

interface Finding {
  where: string
  rule: string
  impact: string
  targets: string[]
  /** axe's own explanation of the first node (colours and ratio for contrast) */
  detail: string
}

async function scan(page: Page, where: string, out: Finding[]) {
  // the pointer rests in a corner (not over the control just clicked, where a hover style or a
  // tooltip could cover it) and every transition has ended before axe measures colours
  await page.mouse.move(1, 1)
  await settled(page)
  const r = await new AxeBuilder({ page }).analyze()
  for (const v of r.violations) {
    if (v.impact !== 'serious' && v.impact !== 'critical') continue
    out.push({
      where,
      rule: v.id,
      impact: v.impact,
      targets: v.nodes.map((n) => n.target.join(' ')),
      detail: (v.nodes[0]?.any[0] ?? v.nodes[0]?.all[0] ?? v.nodes[0]?.none[0])?.message ?? '',
    })
  }
}

for (const bp of BREAKPOINTS)
  for (const lang of ['en', 'fr'] as const)
    for (const scheme of ['light', 'dark'] as const)
      test(`axe: no serious or critical findings · ${bp.name} · ${lang} · ${scheme}`, async ({
        browser,
      }, info) => {
        test.setTimeout(300_000)
        const ctx = await browser.newContext({
          viewport: { width: bp.width, height: bp.height },
          colorScheme: scheme,
          baseURL: info.project.use.baseURL,
        })
        const page = await ctx.newPage()
        // some browsers allow copying here and some don't: always scan the fuller message, with the link
        await page.addInitScript(() =>
          Object.defineProperty(navigator, 'clipboard', { value: undefined }),
        )
        await page.goto(`/#lang=${lang}`)
        // the first-visit guide, open
        await expect(page.locator('#guideDlg')).toBeVisible()
        const found: Finding[] = []
        await scan(page, 'guide dialog', found)
        await page.locator('#guideOk').click()
        let scans = 1
        for (const mode of MODES) {
          await openMode(page, mode)
          for (const tab of await panelTabs(page)) {
            await openTab(page, tab)
            // the map's fire card, opened from the list of fires
            if (tab === 'mapctl' && mode === 'map') {
              await page.locator('#mapTop [data-fire]').first().click()
              await expect(page.locator('#mapCard')).toBeVisible()
            }
            await page.waitForTimeout(300)
            await scan(page, `${mode}/${tab}`, found)
            scans++
          }
          // Season with a weather brush picked: the paint bar shows over the timeline
          if (mode === 'season') {
            await openTab(page, 'weather')
            await page.locator('[data-brush]').first().click()
            await expect(page.locator('#paintBar')).toBeVisible()
            await scan(page, 'season/brush picked', found)
            await page.keyboard.press('Escape')
            await expect(page.locator('#paintBar')).toBeHidden()
            scans++
            // the old vs new FWI view (#48), and the message after Share (#56)
            await page.locator('[data-view="compare"]').click()
            await expect(page.locator('#cmpNewer')).toBeVisible()
            await page.locator('#shareBtn').click()
            await expect(page.locator('.linknotice')).toBeVisible()
            await scan(page, 'season/old vs new FWI, link message', found)
            // without clipboard access it shows the link and stays until closed, over other controls
            await page.locator('.linknotice button').click()
            await expect(page.locator('.linknotice')).toHaveCount(0)
            await page.locator('[data-view="floor"]').click()
            scans++
          }
          // every step of the 10-minute lesson (#50), then back to Season
          if (mode === 'season') {
            await page.locator('#helpBtn').click()
            await page.locator('#guideLesson').click()
            for (let i = 0; i < 5; i++) {
              await expect(page.locator(`.lesson[data-step="${i}"]`)).toBeVisible()
              if (i === 3) await page.locator('[data-try="0"]').click()
              if (i === 4) await expect(page.locator('.lessonopt')).toHaveCount(2)
              await page.waitForTimeout(300)
              await scan(page, `lesson step ${i + 1}`, found)
              await page.locator('#lessonNext').click()
              scans++
            }
            await expect(page.locator('.lesson')).toHaveCount(0)
          }
          // the panel closed: quick bars take its place
          await page.locator('#pToggle').click()
          await scan(page, `${mode}/panel closed`, found)
          await page.locator('#pToggle').click()
          scans++
        }
        const tracked = found.filter((f) => TRACKED[f.rule])
        const failing = found.filter((f) => !TRACKED[f.rule])
        for (const f of tracked)
          console.log(
            `tracked in ${TRACKED[f.rule]}: ${f.where} ${f.rule} ${f.targets.join(' | ')}`,
          )
        console.log(
          `${bp.name} ${lang} ${scheme}: ${scans} scans, ${failing.length} failing findings`,
        )
        expect(failing).toEqual([])
        await ctx.close()
      })
