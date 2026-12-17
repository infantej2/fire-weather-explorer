// Live weather from Open-Meteo: place search and ERA5 reanalysis for a past season.
import type { HourlyColumns } from '../engine/compare.ts'
import { SEASON_DAYS, type DayWeather } from '../engine/index.ts'

const round1 = (v: number): number => Math.round(v * 10) / 10

/** A place from the Open-Meteo geocoding API (only the fields used here). */
export interface Place {
  id?: number
  name: string
  admin1?: string
  latitude: number
  longitude: number
  elevation?: number
  country_code?: string
}

export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
export const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
/** Requests give up after this long, ms. */
export const TIMEOUT_MS = 20_000

export const geocodeUrl = (query: string, lang: 'en' | 'fr'): string =>
  `${GEOCODING_URL}?count=8&language=${lang}&format=json&name=${encodeURIComponent(query)}`

/** Hourly data from March 31, in GMT. It ends on October 2 so September 30 is whole in local time. */
export const archiveUrl = (p: Place, year: number): string =>
  `${ARCHIVE_URL}?latitude=${p.latitude}&longitude=${p.longitude}&start_date=${year}-03-31&end_date=${year}-10-02` +
  '&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&timezone=GMT'

/** Keeps results with a usable name and coordinates; Canadian places first. */
export function filterPlaces(response: unknown): Place[] {
  const results = (response as { results?: unknown } | null)?.results
  const rs = (Array.isArray(results) ? results : []).filter(
    (p): p is Place =>
      !!p &&
      typeof p.name === 'string' &&
      isFinite(p.latitude) &&
      isFinite(p.longitude) &&
      Math.abs(p.latitude) <= 90 &&
      Math.abs(p.longitude) <= 180,
  )
  return rs.filter((p) => p.country_code === 'CA').concat(rs.filter((p) => p.country_code !== 'CA'))
}

export interface Hourly {
  time: unknown[]
  temperature_2m: (number | null)[]
  relative_humidity_2m: (number | null)[]
  wind_speed_10m: (number | null)[]
  precipitation: (number | null)[]
}

/** Why a live season could not be built. */
export class LiveSeasonError extends Error {
  readonly reason: 'short' | 'missing'
  constructor(reason: 'short' | 'missing') {
    super(reason)
    this.reason = reason
  }
}

/**
 * Daily noon weather for April 1 to September 30 from hourly ERA5 data starting March 31 00:00 GMT.
 * Noon is local standard time, from the longitude; rain is summed over the 24 hours to noon.
 * Throws LiveSeasonError('short') if the archive ends early, ('missing') for a gap at noon.
 */
export function hourlyToSeason(h: Hourly, longitude: number): DayWeather[] {
  const noonUTC = 12 - Math.round(longitude / 15)
  const days: DayWeather[] = []
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const i = d * 24 + noonUTC
    if (i >= h.time.length) break
    let rain = 0
    for (let k = i - 23; k <= i; k++) rain += h.precipitation[k] || 0
    const t = h.temperature_2m[i]
    if (t == null) throw new LiveSeasonError('missing')
    days.push({
      T: round1(t),
      H: Math.round(h.relative_humidity_2m[i] as number),
      W: round1(h.wind_speed_10m[i] as number),
      R: round1(rain),
    })
  }
  if (days.length < SEASON_DAYS) throw new LiveSeasonError('short')
  return days
}

/** The same hours as columns, for FWI2025. Undefined if any hour is missing: it needs an unbroken run. */
export function hourlyColumns(h: Hourly): HourlyColumns | undefined {
  const cols = [h.temperature_2m, h.relative_humidity_2m, h.wind_speed_10m, h.precipitation]
  if (cols.some((c) => c.length !== h.time.length || c.some((v) => v == null))) return undefined
  const [T, H, W, R] = cols as number[][]
  return { T: T!, H: H!, W: W!, R: R! }
}

/** Stable id for a live season, as the legacy app made it. */
export const liveSeasonId = (p: Place, year: number): string =>
  `live_${Math.abs(Math.round(Number(p.id))) || Math.round((p.latitude + 90) * 1e4)}_${year}`

/** Elevation used when the geocoder gives none, m. */
export const DEFAULT_ELEVATION = 300

async function getJSON(url: string, signal?: AbortSignal): Promise<unknown> {
  const ctl = new AbortController()
  const tm = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  signal?.addEventListener('abort', () => ctl.abort())
  try {
    const r = await fetch(url, { signal: ctl.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } finally {
    clearTimeout(tm)
  }
}

export async function searchPlaces(
  query: string,
  lang: 'en' | 'fr',
  signal?: AbortSignal,
): Promise<Place[]> {
  return filterPlaces(await getJSON(geocodeUrl(query, lang), signal))
}

export interface LiveSeason {
  id: string
  place: Place
  year: number
  site: { lat: number; lon: number; elev: number }
  days: DayWeather[]
  hourly?: HourlyColumns
}

export async function loadLiveSeason(
  p: Place,
  year: number,
  signal?: AbortSignal,
): Promise<LiveSeason> {
  const j = (await getJSON(archiveUrl(p, year), signal)) as { hourly: Hourly }
  return {
    id: liveSeasonId(p, year),
    place: p,
    year,
    site: { lat: p.latitude, lon: p.longitude, elev: p.elevation || DEFAULT_ELEVATION },
    days: hourlyToSeason(j.hourly, p.longitude),
    hourly: hourlyColumns(j.hourly),
  }
}
