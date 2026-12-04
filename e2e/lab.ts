// The five Fire lab cases the parity tests use (issue #8), and how to set one up through the UI.
import type { Page } from '@playwright/test'
import { goToDay, openLab, pickSeason, setControl, type SeasonPick } from './legacy.ts'

export interface LabCase {
  name: string
  season: SeasonPick
  day: number
  /** Control id and value, set in this order */
  controls: [string, number | string][]
}

export const LAB_CASES: LabCase[] = [
  {
    // the app's opening day with the default C-2 setup, on a steeper slope, wind quartering
    name: 'C-2 on2026 day 102',
    season: { real: 'on2026' },
    day: 102,
    controls: [
      ['ps', 30],
      ['wd', 45],
      ['et', 90],
    ],
  },
  {
    // mixedwood with a quarter conifer, flat ground, wind across the slope
    name: 'M-1 pc 25 on2026 day 70',
    season: { real: 'on2026' },
    day: 70,
    controls: [
      ['fuel', 'M1'],
      ['pc', 25],
      ['ps', 0],
      ['wd', -90],
      ['et', 45],
    ],
  },
  {
    // standing grass at 60 % curing in the invented heat wave, with the user's own wind
    name: 'O-1b cur 60 heat day 70 wind 35',
    season: { made: 'heat' },
    day: 70,
    controls: [
      ['fuel', 'O1b'],
      ['cur', 60],
      ['ps', 10],
      ['lws', 35],
      ['et', 20],
    ],
  },
  {
    // mature pine in Lytton 2021 with the user's own FFMC and BUI, wind blowing downhill, two hours
    name: 'C-3 lyt2021 day 89 FFMC 94.5 BUI 150',
    season: { real: 'lyt2021' },
    day: 89,
    controls: [
      ['fuel', 'C3'],
      ['lffmc', 94.5],
      ['lbui', 150],
      ['wd', 180],
      ['ps', 45],
      ['et', 120],
    ],
  },
  {
    // spruce–balsam slash a minute after ignition on the steepest slope
    name: 'S-2 fmm2016 day 32 one minute',
    season: { real: 'fmm2016' },
    day: 32,
    controls: [
      ['fuel', 'S2'],
      ['ps', 60],
      ['wd', 15],
      ['et', 1],
    ],
  },
]

/** Season and day in Season mode, then Fire lab with the case's setup. */
export async function setUpCase(page: Page, c: LabCase): Promise<void> {
  await pickSeason(page, c.season)
  await goToDay(page, c.day)
  await openLab(page)
  await page.locator('[data-ptab="fire"]').click()
  for (const [id, v] of c.controls) await setControl(page, id, v)
}
