// What the old vs new FWI view reads from a season: the two values per day and the days worth a look.
import { COMPARE_HOUR, type CompareDay } from '../engine/compare.ts'
import type { DayCodes } from '../engine/index.ts'

/** Gaps smaller than this are called close. */
export const CLOSE = 2

export interface Picks {
  /** Day FWI2025 is furthest above the older FWI */
  newer: number | null
  /** Day the older FWI is furthest above FWI2025 */
  older: number | null
  /** Day with the longest active burning */
  active: number | null
}

/** Rain between the older FWI's 1 pm reading and the hour the two are compared at, mm. */
export const rainAfterReading = (d: CompareDay): number =>
  d.hours.reduce((sum, h) => sum + (h.hour > 13 && h.hour <= COMPARE_HOUR ? h.rain : 0), 0)

/** The days that show the differences best. A kind with no clear example is null. */
export function pickDays(days: readonly (CompareDay | null)[], codes: readonly DayCodes[]): Picks {
  const best = (score: (c: CompareDay, i: number) => number, min: number) => {
    let at: number | null = null
    let top = min
    days.forEach((c, i) => {
      const s = c ? score(c, i) : -Infinity
      if (s > top) [at, top] = [i, s]
    })
    return at
  }
  const gap = (c: CompareDay, i: number) => (c.late === null ? 0 : c.late - codes[i]!.fwi)
  const newer = best(gap, CLOSE)
  const older = best((c, i) => -gap(c, i), CLOSE)
  // a third day, so the list never names one day twice
  const active = best((c, i) => (i === newer || i === older ? 0 : c.active), 0)
  return { newer, older, active }
}
