// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.
// If a copy of the MPL was not distributed with this file, You can obtain one at
// https://mozilla.org/MPL/2.0/.
//
// FWI2025: the hourly Fire Weather Index System, with its grassland codes and daily summary.
// Ported from cffdrs-ng (https://github.com/nrcan-cfs-fire/cffdrs-ng), Canadian Forest Service,
// version 2026-08-13, commit ed143d7: NG_FWI.py, daily_summaries.py and util.py.
// See docs/decisions/fwi2025-port.md.
//
// Do not use these codes as FBP input. FBP is built on the older daily FWI (fwi.ts), and the
// cffdrs-ng README says FWI2025 should not feed it. This file is not exported from index.ts.

/** One hour of weather, in local standard or daylight time (the site's fixed UTC offset). */
export interface HourWeather {
  year: number
  /** 1 to 12 */
  month: number
  day: number
  /** 0 to 23 */
  hour: number
  /** Temperature, °C */
  T: number
  /** Relative humidity, % */
  H: number
  /** Wind speed at 10 m, km/h */
  W: number
  /** Rain over the hour, mm */
  R: number
}

export interface Fwi2025Site {
  lat: number
  lon: number
  /** Hours from UTC, one value for the whole run */
  utcOffset: number
}

/** FWI2025 output for one hour. */
export interface HourCodes {
  /** Share of grass that is cured, % (default curve for the Boreal Plains) */
  cured: number
  /** Solar radiation estimated from the sun's height, temperature and humidity, kW/m² */
  solrad: number
  /** Decimal hours. Sunset can pass 24. */
  sunrise: number
  sunset: number
  /** Fine fuel moisture, % */
  mcffmc: number
  ffmc: number
  dmc: number
  dc: number
  isi: number
  bui: number
  fwi: number
  dsr: number
  mcgfmcMatted: number
  mcgfmcStanding: number
  gfmc: number
  gsi: number
  gfwi: number
}

/** FWI2025 summary of one burning day, which runs from 05:00 to 04:00 the next morning. */
export interface DaySummary {
  year: number
  month: number
  day: number
  sunrise: number
  sunset: number
  /** Hour of the day's peak burning conditions, 0 to 23 */
  peakHour: number
  /** Hours from the first to the last hour with a smoothed ISI of 5 or more */
  duration: number
  // values at the peak hour
  ffmc: number
  dmc: number
  dc: number
  isi: number
  bui: number
  fwi: number
  dsr: number
  gfmc: number
  gsi: number
  gfwi: number
  windSmooth: number
  isiSmooth: number
  gsiSmooth: number
}

const START = { ffmc: 85, dmc: 6, dc: 15 } as const
/** Canopy rain thresholds, mm */
const RAIN_FFMC = 0.5
const RAIN_DMC = 1.5
const RAIN_DC = 2.8
const DMC_DRYING = 2.22e-4
const DC_DRYING = 1.5e-2
/** Dry hours after which a new rain starts over at the canopy */
const CANOPY_DRY_HOURS = 5
/** Grass fuel load, kg/m² */
const GRASS_LOAD = 0.35
/** Grass counts as matted before July 1 and standing from then on. */
const STANDING_MONTH = 7
const STANDING_DAY = 1
const BURNING_DAY_START = 5
const ACTIVE_ISI = 5

const { exp, log, sqrt, PI, sin, cos, tan, acos, min, max, floor } = Math
const DAY_MS = 864e5
const dayNumber = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / DAY_MS

/** Rounds to a whole number, with halves going to the even one, as Python and R do. */
function roundEven(x: number): number {
  const f = floor(x)
  const diff = x - f
  if (diff !== 0.5) return Math.round(x)
  return f % 2 === 0 ? f : f + 1
}

/** Rounds to one decimal from the exact stored value, with ties going to the even digit. */
function round1(x: number): number {
  // a tie at the second decimal can only be stored exactly when it ends in .25 or .75
  const quarters = x * 4
  if (Number.isInteger(quarters) && quarters % 2 !== 0) return roundEven(x * 10) / 10
  return Number(x.toFixed(1))
}

/** Rain that gets past the canopy this hour, mm. */
function effectiveRain(
  rain: number,
  before: number,
  threshold: number,
  subtract: number,
  rate: number,
): number {
  if (round1(rain + before) <= threshold) return 0
  if (round1(before) > threshold) return rain * rate
  return (before + rain) * rate - subtract
}

const FF = 14875 / 101
const ffmcToMoisture = (f: number): number => (FF * (101 - f)) / (59.5 + f)
const moistureToFfmc = (m: number): number => (59.5 * (250 - m)) / (FF + m)
const dmcToMoisture = (d: number): number => 280 / exp(d / 43.43) + 20
const moistureToDmc = (m: number): number => 43.43 * log(280 / (m - 20))
const dcToMoisture = (d: number): number => 400 * exp(-d / 400)
const moistureToDc = (m: number): number => 400 * log(400 / m)

function fineFuelMoisture(last: number, wx: HourWeather, rainBefore: number): number {
  const { T, H, W } = wx
  const rain = effectiveRain(wx.R, rainBefore, RAIN_FFMC, RAIN_FFMC, 1)
  let m = last
  if (rain > 0) {
    m += 42.5 * rain * exp(-100 / (251 - last)) * (1 - exp(-6.93 / rain))
    if (last > 150) m += 1.5e-3 * (last - 150) ** 2 * sqrt(rain)
    m = min(m, 250)
  }
  const e1 = 0.18 * (21.1 - T) * (1 - exp(-0.115 * H))
  const wet = 0.618 * H ** 0.753 + 10 * exp((H - 100) / 10) + e1
  const dry = 0.942 * H ** 0.679 + 11 * exp((H - 100) / 10) + e1
  const toward = (target: number, eta: number): number => {
    const k0 = 0.424 * (1 - eta ** 1.7) + 0.0694 * sqrt(W) * (1 - eta ** 8)
    return target + (m - target) * 10 ** -(0.1158 * exp(0.0365 * T) * k0)
  }
  if (m < wet) return toward(wet, (100 - H) / 100)
  if (m <= dry) return m
  return toward(dry, H / 100)
}

/** Daylight check. Sunset can pass 24, so early hours are also tried as hours past midnight. */
const isDaylight = (hour: number, sunrise: number, sunset: number): boolean =>
  (sunrise <= hour && hour <= sunset) || (hour < 6 && sunrise <= hour + 24 && hour + 24 <= sunset)

function duffMoisture(last: number, wx: HourWeather, day: boolean, rainBefore: number): number {
  const rain = effectiveRain(wx.R, rainBefore, RAIN_DMC, 1.27, 0.92)
  const dmc = moistureToDmc(last)
  let b: number
  if (dmc <= 33) b = 100 / (0.3 * dmc + 0.5)
  else if (dmc <= 65) b = -1.3 * log(dmc) + 14
  else b = 6.2 * log(dmc) - 17.2
  let m = min(last + (1e3 * rain) / (b * rain + 48.77), 300)
  if (day) {
    const T = round1(wx.T) < 0 ? 0 : wx.T
    m = (m - 20) * exp((-DMC_DRYING * T * (100 - wx.H)) / 43.43) + 20
  }
  return min(m, 300)
}

function droughtMoisture(last: number, wx: HourWeather, day: boolean, rainBefore: number): number {
  const rain = effectiveRain(wx.R, rainBefore, RAIN_DC, 1.27, 0.83)
  let m = min(last + (3.937 * rain) / 2, 400)
  if (day) {
    const pe = round1(wx.T) > 0 ? DC_DRYING * wx.T + 3 / 16 : 0
    m *= exp(-pe / 400)
  }
  return min(m, 400)
}

function spreadIndex(wind: number, ffmc: number): number {
  const m = ffmcToMoisture(ffmc)
  const fw = roundEven(wind) >= 40 ? 12 * (1 - exp(-0.0818 * (wind - 28))) : exp(0.05039 * wind)
  return 0.208 * fw * 91.9 * exp(-0.1386 * m) * (1 + m ** 5.31 / 4.93e7)
}

function buildup(dmc: number, dc: number): number {
  const b = dmc === 0 && dc === 0 ? 0 : (0.8 * dc * dmc) / (dmc + 0.4 * dc)
  if (b >= dmc) return b
  return max(dmc - ((0.92 + (0.0114 * dmc) ** 1.7) * (dmc - b)) / dmc, 0)
}

function fireWeatherIndex(isi: number, bui: number): number {
  const b =
    bui > 80
      ? (0.1 * isi * 1000) / (25 + 108.64 / exp(0.023 * bui))
      : 0.1 * isi * (0.626 * bui ** 0.809 + 2)
  return b <= 1 ? b : exp(2.72 * (0.434 * log(b)) ** 0.647)
}

function grassMoisture(
  last: number,
  wx: Pick<HourWeather, 'T' | 'H' | 'W'>,
  rain: number,
  solrad: number,
): number {
  const { T, H, W } = wx
  const mo = rain === 0 ? last : min(last + (rain / GRASS_LOAD) * 100, 250)
  const fuelT = T + 17.9 * solrad * exp(-0.034 * W)
  const vapour = (t: number): number => 6.107 * 10 ** ((7.5 * t) / (t + 237))
  const fuelH = fuelT > T ? (H * vapour(T)) / vapour(fuelT) : H
  const e1 = 0.27 * (26.7 - fuelT) * (1 - 1 / exp(0.115 * fuelH))
  const dry = 1.62 * fuelH ** 0.532 + 13.7 * exp((fuelH - 100) / 13) + e1
  const wet = 1.42 * fuelH ** 0.512 + 12 * exp((fuelH - 100) / 18) + e1
  if (mo === dry || (mo >= wet && mo < dry)) return mo
  const drying = mo > dry
  const target = drying ? dry : wet
  const a = max((drying ? fuelH : 100 - fuelH) / 100, 0)
  const k =
    (0.424 * (1 - a ** 1.7) + 0.0694 * sqrt(W) * (1 - a ** 8)) * 0.389633 * exp(0.0365 * fuelT)
  return target + (mo - target) * exp(-log(10) * k)
}

const curingFactor = (cured: number): number =>
  cured >= 20 ? 1.036 / (1 + 103.989 * exp(-0.0996 * (cured - 20))) : 0

/** The moisture that would give the same chance of sustained flaming, on the FFMC scale. */
function grassCode(moisture: number, cured: number, wind: number): number {
  const windTerm = 0.075 * (0.75 * wind)
  const ignition = 1 / (1 + exp(-(1.49 - 0.11 * moisture + windTerm)))
  const p = curingFactor(cured) * ignition
  const m = p > 0 ? (log(p / (1 - p)) - 1.49 - windTerm) / -0.11 : 250
  return moistureToFfmc(min(m, 250))
}

function grassSpreadIndex(wind: number, m: number, cured: number, standing: boolean): number {
  const [slope, base, rate] = standing ? [0.269, 1.4, 0.838] : [0.209, 1.1, 0.715]
  const fw = 16.67 * (wind < 5 ? 0.054 + slope * wind : base + rate * (wind - 5) ** 0.844)
  const windy = roundEven(wind) >= 10
  let fm = 0
  if (m < 12) fm = exp(-0.108 * m)
  else if (m < 20 && !windy) fm = 0.6838 - 0.0342 * m
  else if (m < 23.9 && windy) fm = 0.547 - 0.0228 * m
  return 1.11 * fw * max(fm, 0) * curingFactor(cured)
}

function grassFireWeatherIndex(gsi: number): number {
  const intensity = 300 * GRASS_LOAD * (gsi / 1.11)
  return intensity > 100 ? log(intensity / 60) / 0.14 : intensity / 25
}

/** Share of grass cured, %, every 10 days from March 12. */
const CURED = [
  96, 95, 93, 92, 90.5, 88.4, 84.4, 78.1, 68.7, 50.3, 32.9, 23, 22, 21, 20, 25.7, 35, 43, 49.8, 60,
  68, 72, 75, 78.9, 86, 96,
] as const

function curedOn(y: number, m: number, d: number): number {
  const today = dayNumber(y, m, d)
  let start = dayNumber(y, 3, 12)
  if (today < start) start = dayNumber(y - 1, 3, 12)
  const n = today - start + 1
  if (n >= (CURED.length - 1) * 10) return CURED[CURED.length - 1]!
  const i = floor(n / 10)
  return CURED[i]! + (CURED[i + 1]! - CURED[i]!) * ((n % 10) / 10)
}

interface Sun {
  sunrise: number
  sunset: number
  declination: number
  /** Minutes to add to clock time for true solar time */
  offset: number
}

function sunOn(y: number, m: number, d: number, { lat, lon, utcOffset }: Fwi2025Site): Sun {
  const yearStart = dayNumber(y, 1, 1)
  const yearDays = dayNumber(y + 1, 1, 1) - yearStart
  const a = (2 * PI * (dayNumber(y, m, d) - yearStart)) / yearDays
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * cos(a) -
      0.032077 * sin(a) -
      0.014615 * cos(2 * a) -
      0.040849 * sin(2 * a))
  const declination =
    0.006918 -
    0.399912 * cos(a) +
    0.070257 * sin(a) -
    0.006758 * cos(2 * a) +
    0.000907 * sin(2 * a) -
    0.002697 * cos(3 * a) +
    0.00148 * sin(3 * a)
  const phi = (lat * PI) / 180
  const x = cos((90.833 * PI) / 180) / (cos(phi) * cos(declination)) - tan(phi) * tan(declination)
  const half = (180 / PI) * acos(max(-1, min(1, x)))
  return {
    sunrise: (720 - 4 * (lon + half) - eq) / 60 + utcOffset,
    sunset: (720 - 4 * (lon - half) - eq) / 60 + utcOffset,
    declination,
    offset: eq + 4 * lon - 60 * utcOffset,
  }
}

function solarRadiation(wx: HourWeather, sun: Sun, lat: number): number {
  const phi = (lat * PI) / 180
  const angle = (((wx.hour * 60 + sun.offset) / 4 - 180) * PI) / 180
  const height = sin(phi) * sin(sun.declination) + cos(phi) * cos(sun.declination) * cos(angle)
  const vpd = 6.11 * (1 - wx.H / 100) * exp((17.29 * wx.T) / (wx.T + 237.3))
  const s = max(height, 0) * 0.92 * (1 - exp(-0.22 * vpd))
  return s < 1e-4 ? 0 : s
}

/** Throws if hours are missing, repeated or out of order, or a value is outside its range. */
function checkHours(hours: readonly HourWeather[]): void {
  hours.forEach((h, i) => {
    const ok = isFinite(h.T) && h.H >= 0 && h.H <= 100 && h.W >= 0 && h.R >= 0
    if (!ok) throw new RangeError(`FWI2025: weather out of range at hour ${i}`)
    const p = hours[i - 1]
    if (!p) return
    const gap =
      (dayNumber(h.year, h.month, h.day) - dayNumber(p.year, p.month, p.day)) * 24 + h.hour - p.hour
    if (gap !== 1) throw new RangeError(`FWI2025: hours must follow each other (hour ${i})`)
  })
}

/**
 * Runs FWI2025 hour by hour from the standard spring start values.
 * `hours` must be one unbroken run, in the site's fixed UTC offset.
 */
export function computeHourly(hours: readonly HourWeather[], site: Fwi2025Site): HourCodes[] {
  checkHours(hours)
  const first = hours[0]
  if (!first) return []
  const firstDay = dayNumber(first.year, first.month, first.day)
  let standingFrom = dayNumber(first.year, STANDING_MONTH, STANDING_DAY)
  // a run that starts after July 1 stays matted until the next July, as cffdrs-ng does
  if (standingFrom < firstDay) {
    standingFrom = dayNumber(first.year + 1, STANDING_MONTH, STANDING_DAY)
  }

  let mcffmc = ffmcToMoisture(START.ffmc)
  let mcdmc = dmcToMoisture(START.dmc)
  let mcdc = dcToMoisture(START.dc)
  let matted = ffmcToMoisture(START.ffmc)
  let standing = matted
  let rainBefore = 0
  let dryHours = 0
  let sunDay = NaN
  let sun!: Sun
  let cured = 0

  return hours.map((wx) => {
    const today = dayNumber(wx.year, wx.month, wx.day)
    if (today !== sunDay) {
      sunDay = today
      sun = sunOn(wx.year, wx.month, wx.day, site)
      cured = curedOn(wx.year, wx.month, wx.day)
    }
    if (round1(wx.R) > 0 || rainBefore === 0) dryHours = 0
    else if (++dryHours >= CANOPY_DRY_HOURS) {
      rainBefore = 0
      dryHours = 0
    }

    const day = isDaylight(wx.hour, sun.sunrise, sun.sunset)
    const solrad = solarRadiation(wx, sun, site.lat)
    mcffmc = fineFuelMoisture(mcffmc, wx, rainBefore)
    mcdmc = duffMoisture(mcdmc, wx, day, rainBefore)
    mcdc = droughtMoisture(mcdc, wx, day, rainBefore)
    rainBefore += wx.R
    matted = grassMoisture(matted, wx, wx.R, solrad)
    // standing grass holds little rain and gets no extra heat from the sun
    standing = grassMoisture(standing, wx, wx.R * 0.06, 0)

    const ffmc = moistureToFfmc(mcffmc)
    const dmc = moistureToDmc(mcdmc)
    const dc = moistureToDc(mcdc)
    const isi = spreadIndex(wx.W, ffmc)
    const bui = buildup(dmc, dc)
    const fwi = fireWeatherIndex(isi, bui)
    const isStanding = today >= standingFrom
    const grass = isStanding ? standing : matted
    const gsi = grassSpreadIndex(wx.W, grass, cured, isStanding)
    return {
      cured,
      solrad,
      sunrise: sun.sunrise,
      sunset: sun.sunset,
      mcffmc,
      ffmc,
      dmc,
      dc,
      isi,
      bui,
      fwi,
      dsr: 0.0272 * fwi ** 1.77,
      mcgfmcMatted: matted,
      mcgfmcStanding: standing,
      gfmc: grassCode(grass, cured, wx.W),
      gsi,
      gfwi: grassFireWeatherIndex(gsi),
    }
  })
}

/** Smooths with weights 1-4-6-4-1, 1-2-1 next to the ends, and leaves the ends as they are. */
function smooth(v: readonly number[]): number[] {
  const n = v.length
  return v.map((x, i) => {
    const edge = min(i, n - 1 - i)
    if (edge === 0) return x
    const near = v[i - 1]! + v[i + 1]!
    if (edge === 1) return (near + 2 * x) / 4
    return (v[i - 2]! + v[i + 2]! + 4 * near + 6 * x) / 16
  })
}

/**
 * Summarizes hourly codes by burning day. A day with 12 hours or fewer is left out.
 * `codes` must come from computeHourly(hours).
 */
export function summarizeDays(
  hours: readonly HourWeather[],
  codes: readonly HourCodes[],
): DaySummary[] {
  const first = hours[0]
  if (!first) return []
  const standingFrom = dayNumber(first.year, STANDING_MONTH, STANDING_DAY)
  const groups = new Map<number, number[]>()
  hours.forEach((h, i) => {
    const key = dayNumber(h.year, h.month, h.day) - (h.hour < BURNING_DAY_START ? 1 : 0)
    const g = groups.get(key)
    if (g) g.push(i)
    else groups.set(key, [i])
  })

  const out: DaySummary[] = []
  for (const idx of groups.values()) {
    if (idx.length <= 12) continue
    const start = hours[idx[0]!]!
    const { sunrise, sunset } = codes[idx[0]!]!
    const wind = smooth(idx.map((i) => hours[i]!.W))
    const isi = idx.map((i, k) => spreadIndex(wind[k]!, codes[i]!.ffmc))
    // a day too wet to burn has no real peak, so cffdrs-ng reports its 13th hour
    const wet = max(...idx.map((i) => codes[i]!.ffmc)) < 85
    const peak = wet ? 12 : isi.indexOf(max(...isi))
    const on = isi.findIndex((x) => x >= ACTIVE_ISI)
    const off = isi.findLastIndex((x) => x >= ACTIVE_ISI)
    const c = codes[idx[peak]!]!
    const isStanding = dayNumber(start.year, start.month, start.day) >= standingFrom
    out.push({
      year: start.year,
      month: start.month,
      day: start.day,
      sunrise,
      sunset,
      peakHour: hours[idx[peak]!]!.hour,
      duration: on < 0 ? 0 : off - on + 1,
      ffmc: c.ffmc,
      dmc: c.dmc,
      dc: c.dc,
      isi: c.isi,
      bui: c.bui,
      fwi: c.fwi,
      dsr: c.dsr,
      gfmc: c.gfmc,
      gsi: c.gsi,
      gfwi: c.gfwi,
      windSmooth: wind[peak]!,
      isiSmooth: isi[peak]!,
      gsiSmooth: grassSpreadIndex(
        wind[peak]!,
        isStanding ? c.mcgfmcStanding : c.mcgfmcMatted,
        c.cured,
        isStanding,
      ),
    })
  }
  return out
}
