// The map's season calendar, kept outside map/ so first-load code (the store, the header) can use
// it without pulling map data into the first load.

/** The map's season: 2026, Apr 1 (day of year 91) to Sep 30, 183 days. */
export const MAP_YEAR = 2026
export const MAP_DOY0 = 91
export const MAP_DAYS = 183

/** Month (0–11) and day of month of map day `d`, 0 = April 1. */
export function mapDate(d: number): { month: number; day: number } {
  const t = new Date(Date.UTC(MAP_YEAR, 0, 1) + (MAP_DOY0 + d - 1) * 864e5)
  return { month: t.getUTCMonth(), day: t.getUTCDate() }
}
