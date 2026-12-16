// The older daily FWI beside FWI2025 on one season's weather (#48). Not exported from index.ts: it
// uses fwi2025.ts, which must stay away from the Fire lab.
//
// Both versions start from the same values at the same moment, the noon reading of the day before
// codes start, so they see the same rain and wind from then on.
import { computeHourly, summarizeDays, type HourWeather } from './fwi2025.ts'

/** Days from April 1 to September 30 */
const SEASON_DAYS = 183
const HOUR_MS = 36e5

/** Hourly weather from March 31 00:00 GMT, one value per hour and no gaps. */
export interface HourlyColumns {
  /** Temperature, °C */
  T: ArrayLike<number>
  /** Relative humidity, % */
  H: ArrayLike<number>
  /** Wind speed, km/h */
  W: ArrayLike<number>
  /** Rain over the hour before, mm */
  R: ArrayLike<number>
}

/**
 * The hour the two versions are compared at, in daylight time. The older FWI uses weather from about
 * 13:00 to estimate the late afternoon, usually taken as 16:00 or 17:00 (NG-FWI report, p. 30).
 */
export const COMPARE_HOUR = 17
/** The burning day runs from 05:00 to 04:00 the next morning, as in the FWI2025 daily summary. */
export const DAY_START_HOUR = 5

export interface CompareHour {
  /** Daylight time, 5 to 28: 24 and up are after midnight */
  hour: number
  /** FWI2025 */
  fwi: number
  /** Rain over the hour before, mm */
  rain: number
}

export interface CompareDay {
  /** FWI2025 at COMPARE_HOUR, or null when the weather ends before it */
  late: number | null
  hours: CompareHour[]
  /** FWI2025's own peak for the day */
  peak: number
  /** Daylight time of the peak, 0 to 23 */
  peakHour: number
  /** Hours from the first to the last hour with a smoothed ISI of 5 or more */
  active: number
  /** Decimal hours, daylight time */
  sunrise: number
  sunset: number
}

/** Daylight time for a longitude: one hour ahead of the standard time the noon weather uses. */
export const daylightOffset = (lon: number): number => Math.round(lon / 15) + 1

/**
 * FWI2025 for each season day, or null before codes start.
 * `startDay` is the first day the older FWI is computed.
 */
export function compareSeason(
  h: HourlyColumns,
  site: { lat: number; lon: number },
  year: number,
  startDay: number,
): (CompareDay | null)[] {
  const out: (CompareDay | null)[] = Array.from({ length: SEASON_DAYS }, () => null)
  if (startDay >= SEASON_DAYS) return out
  const utcOffset = daylightOffset(site.lon)
  // hours since March 31 00:00 daylight time; the noon (standard time) reading is at 13:00
  const first = startDay * 24 + 14
  const count = h.T.length + utcOffset - first
  if (count <= 0) return out
  const base = Date.UTC(year, 2, 31)
  const hours = Array.from({ length: count }, (_, i): HourWeather => {
    const at = new Date(base + (first + i) * HOUR_MS)
    const k = first + i - utcOffset
    return {
      year,
      month: at.getUTCMonth() + 1,
      day: at.getUTCDate(),
      hour: at.getUTCHours(),
      T: h.T[k]!,
      H: Math.min(100, h.H[k]!),
      W: h.W[k]!,
      R: h.R[k]!,
    }
  })
  const codes = computeHourly(hours, { ...site, utcOffset })
  for (const s of summarizeDays(hours, codes)) {
    const day = (Date.UTC(s.year, s.month - 1, s.day) - base) / (24 * HOUR_MS) - 1
    if (day < startDay || day >= SEASON_DAYS) continue
    const at = (hour: number) => (day + 1) * 24 + hour - first
    const list: CompareHour[] = []
    for (let hour = DAY_START_HOUR; hour < DAY_START_HOUR + 24; hour++) {
      const i = at(hour)
      if (codes[i]) list.push({ hour, fwi: codes[i].fwi, rain: hours[i]!.R })
    }
    out[day] = {
      late: codes[at(COMPARE_HOUR)]?.fwi ?? null,
      hours: list,
      peak: s.fwi,
      peakHour: s.peakHour,
      active: s.duration,
      sunrise: s.sunrise,
      sunset: s.sunset,
    }
  }
  return out
}
