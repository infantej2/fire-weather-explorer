/** Every season runs April 1 to September 30: 183 days. Day index 0 is April 1. */
export const SEASON_DAYS = 183

const DAY_MS = 864e5

/** Date (UTC midnight) of season day `i` in `year`. */
export function seasonDate(year: number, i: number): Date {
  return new Date(Date.UTC(year, 3, 1) + i * DAY_MS)
}

/** Day of year (1 to 366) of season day `i` in `year`. */
export function dayOfYear(year: number, i: number): number {
  return Math.round((seasonDate(year, i).getTime() - Date.UTC(year, 0, 1)) / DAY_MS) + 1
}

/** Month (1 to 12) of season day `i` in `year`. */
export function seasonMonth(year: number, i: number): number {
  return seasonDate(year, i).getUTCMonth() + 1
}
