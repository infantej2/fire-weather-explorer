import { SEASON_DAYS } from './calendar.ts'
import { clamp, gauss, rng, round1 } from './random.ts'
import type { DayWeather, Site } from './types.ts'

// ---- invented seasons

export const MADE_SEASONS = ['spring', 'heat', 'drizzle', 'wet'] as const
export type MadeSeason = (typeof MADE_SEASONS)[number]

const MADE_SEEDS: Record<MadeSeason, number> = { spring: 7, heat: 11, drizzle: 3, wet: 19 }

/** One of the four invented seasons. Deterministic: the same name gives the same weather. */
export function madeSeason(name: MadeSeason): DayWeather[] {
  const r = rng(MADE_SEEDS[name])
  const out: DayWeather[] = []
  for (let i = 0; i < SEASON_DAYS; i++) {
    const base = 9 + 15 * Math.sin((Math.PI * (i + 5)) / 220)
    let T = Math.round(base + (r() - 0.5) * 8)
    let H = Math.round(48 - (T - 15) * 1.2 + (r() - 0.5) * 20)
    let W = Math.round(8 + r() * 16)
    let R = 0
    if (r() < 0.17) R = Math.round((2 + r() * 12) * 2) / 2
    if (name === 'heat' && i >= 64 && i < 75) {
      T = 31 + Math.round(r() * 4)
      H = 16 + Math.round(r() * 8)
      W = 14 + Math.round(r() * 12)
      R = 0
    }
    if (name === 'heat' && i === 75) {
      T = 17
      H = 88
      W = 22
      R = 24
    }
    if (name === 'drizzle') {
      R = i % 2 === 1 ? 2 : 0
      if (R) H = Math.max(H, 70)
    }
    if (name === 'wet' && i >= 61 && r() < 0.5) R = Math.round((4 + r() * 14) * 2) / 2
    if (R > 0) {
      H = Math.max(H, 72)
      T = Math.min(T, 16)
    }
    out.push({ T: clamp(T, -5, 40), H: clamp(H, 5, 100), W, R })
  }
  return out
}

// ---- typical seasons drawn around 1991–2020 climate normals

/** Monthly climate normals, April to September (6 values each). */
export interface Normals {
  /** Mean daily maximum temperature, °C */
  Tx: readonly number[]
  /** Total precipitation, mm */
  P: readonly number[]
  /** Days with precipitation */
  Pd: readonly number[]
  /** Relative humidity, % */
  RH: readonly number[]
}

const MONTH_LENGTHS = [30, 31, 30, 31, 31, 30] as const

/** Fractional month position of season day `i`, 0 = mid April ... 5 = mid September. */
function monthPos(i: number): number {
  let d = i
  for (let m = 0; m < 6; m++) {
    const len = MONTH_LENGTHS[m]!
    if (d < len) return m + (d + 0.5) / len - 0.5
    d -= len
  }
  return 5.5
}

function interp(arr: readonly number[], x: number): number {
  const a = Math.max(0, Math.min(5, Math.floor(x)))
  const b = Math.min(5, a + 1)
  const f = clamp(x - a)
  return arr[a]! + (arr[b]! - arr[a]!) * f
}

/**
 * Random but realistic season for a place, drawn around its climate normals.
 * Rain days follow a two-state Markov chain; temperature carries a red-noise anomaly.
 */
export function typicalSeason(n: Normals, seed: number): DayWeather[] {
  const r = rng(seed)
  const out: DayWeather[] = []
  let anom = 0
  let wet = false
  for (let i = 0; i < SEASON_DAYS; i++) {
    const x = monthPos(i)
    const m = Math.max(0, Math.min(5, Math.round(x)))
    const p = n.Pd[m]! / MONTH_LENGTHS[m]!
    const p11 = Math.min(0.85, p + 0.25)
    const p01 = (p * (1 - p11)) / (1 - p)
    anom = 0.7 * anom + 3.2 * gauss(r)
    wet = r() < (wet ? p11 : p01)
    const R = wet ? Math.max(0.2, round1((-Math.log(1 - r()) * n.P[m]!) / n.Pd[m]!)) : 0
    const T = round1(interp(n.Tx, x) + anom - (wet ? 3 : 0))
    const H = Math.round(
      clamp(
        interp(n.RH, x) - 1.8 * anom + (wet ? 18 + Math.min(R, 10) : 0) + 6 * gauss(r),
        12,
        100,
      ),
    )
    out.push({ T: clamp(T, -15, 45), H, W: Math.round(5 + r() * 15), R })
  }
  return out
}

// ---- real past seasons

/** Daily weather columns of a bundled real season. */
export interface RealSeasonColumns {
  T: readonly number[]
  H: readonly number[]
  W: readonly number[]
  R: readonly number[]
}

/** Turns column arrays into one weather object per day. */
export function realSeason(cols: RealSeasonColumns): DayWeather[] {
  return cols.T.map((T, i) => ({ T, H: cols.H[i]!, W: cols.W[i]!, R: cols.R[i]! }))
}

// ---- choosing a season

/** Where a season's weather comes from. */
export type SeasonSource =
  | { kind: 'real'; id: string }
  | { kind: 'made'; id: MadeSeason }
  | { kind: 'typical'; id: string; seed: number }

/** Bundled data the season sources draw on (moves to src/data in chunk 4). */
export interface SeasonData {
  real: Readonly<Record<string, RealSeasonColumns & Site & { year: number }>>
  normals: Readonly<Record<string, Normals & Site>>
  madeSite: Site
}

export interface Season {
  days: DayWeather[]
  /** Calendar year the season runs in: the real year, or 2026 for invented and typical seasons */
  year: number
  site: Site
}

/** Default year for invented and typical seasons. */
export const DEFAULT_YEAR = 2026

/** Builds a season from its source. Pure version of the legacy `seasonFor`. */
export function seasonFromSource(source: SeasonSource, data: SeasonData): Season {
  if (source.kind === 'real') {
    const d = data.real[source.id]
    if (!d) throw new Error(`Unknown real season: ${source.id}`)
    return { days: realSeason(d), year: d.year, site: { lat: d.lat, lon: d.lon, elev: d.elev } }
  }
  if (source.kind === 'typical') {
    const d = data.normals[source.id]
    if (!d) throw new Error(`Unknown typical-season place: ${source.id}`)
    return {
      days: typicalSeason(d, source.seed),
      year: DEFAULT_YEAR,
      site: { lat: d.lat, lon: d.lon, elev: d.elev },
    }
  }
  return { days: madeSeason(source.id), year: DEFAULT_YEAR, site: { ...data.madeSite } }
}
