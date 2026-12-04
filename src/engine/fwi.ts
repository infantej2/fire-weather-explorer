import { bui, dc, dmc, ffmc, fwi, isi } from 'cffdrs'
import { seasonMonth } from './calendar.ts'
import type { DayCodes, DayWeather } from './types.ts'

/** Standard spring start-up values. */
export const START_VALUES = { ffmc: 85, dmc: 6, dc: 15 } as const

/** Temperature (°C) that counts toward the start-up run. */
export const START_TEMP = 12
/** Days in a row at or above START_TEMP before codes start (the day after the run). */
export const START_RUN = 3

/**
 * Index of the first day codes are computed: the day after the first run of
 * START_RUN days in a row at START_TEMP °C or warmer. Returns `days.length` if
 * there is no such run. Snow cover is not tracked.
 */
export function startDayOf(days: readonly DayWeather[]): number {
  let run = 0
  for (let i = 0; i < days.length; i++) {
    run = days[i]!.T >= START_TEMP ? run + 1 : 0
    if (run === START_RUN) return Math.min(i + 1, days.length)
  }
  return days.length
}

export interface SeasonCodes {
  startDay: number
  codes: DayCodes[]
}

/**
 * Runs the FWI System day by day over a season that starts on April 1 of `year`.
 * Days before the start-up day hold the start values with ISI, BUI and FWI at 0.
 */
export function computeSeason(
  days: readonly DayWeather[],
  { lat, year }: { lat: number; year: number },
): SeasonCodes {
  const startDay = startDayOf(days)
  let prev: { ffmc: number; dmc: number; dc: number } = START_VALUES
  const codes = days.map((wx, i): DayCodes => {
    if (i < startDay) return { pre: true, ...START_VALUES, isi: 0, bui: 0, fwi: 0 }
    const mon = seasonMonth(year, i)
    const f = ffmc(prev.ffmc, wx.T, wx.H, wx.W, wx.R)
    const m = dmc(prev.dmc, wx.T, wx.H, wx.R, lat, mon)
    const d = dc(prev.dc, wx.T, wx.H, wx.R, lat, mon)
    const s = isi(f, wx.W)
    const b = bui(m, d)
    const day: DayCodes = { ffmc: f, dmc: m, dc: d, isi: s, bui: b, fwi: fwi(s, b) }
    prev = day
    return day
  })
  return { startDay, codes }
}
