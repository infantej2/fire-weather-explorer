// #48: the comparison uses the same weather for both versions and reads each at the right hour.
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { hourlyToSeason, REAL_SEASONS, type Hourly } from '../data/index.ts'
import { decodeHourly } from '../data/hourly/index.ts'
import { compareSeason, COMPARE_HOUR, daylightOffset, type HourlyColumns } from './compare.ts'
import { computeHourly } from './fwi2025.ts'
import { computeSeason } from './index.ts'

const read = (id: string): HourlyColumns =>
  decodeHourly(new Uint8Array(inflateRawSync(readFileSync(`src/data/hourly/${id}.bin`))))
const asApi = (h: HourlyColumns): Hourly => ({
  time: Array.from(h.T),
  temperature_2m: Array.from(h.T),
  relative_humidity_2m: Array.from(h.H),
  wind_speed_10m: Array.from(h.W),
  precipitation: Array.from(h.R),
})

describe.each(Object.keys(REAL_SEASONS))('hourly weather for %s', (id) => {
  const s = REAL_SEASONS[id]!
  const h = read(id)
  const days = hourlyToSeason(asApi(h), s.lon)
  const { codes, startDay } = computeSeason(days, { lat: s.lat, year: s.year })
  const cmp = compareSeason(h, s, s.year, startDay)

  it('gives the noon weather the season already ships', () => {
    const want = days.map((_, i) => ({ T: s.T[i], H: s.H[i], W: s.W[i], R: s.R[i] }))
    expect(days).toEqual(want)
  })

  it('covers every day from the start of the codes, to late afternoon', () => {
    expect(cmp).toHaveLength(codes.length)
    cmp.forEach((c, i) => expect(c === null, `day ${i}`).toBe(i < startDay))
    for (const c of cmp.slice(startDay)) {
      expect(c!.hours.map((x) => x.hour)).toEqual(Array.from({ length: 24 }, (_, k) => k + 5))
      expect(c!.late).toBe(c!.hours.find((x) => x.hour === COMPARE_HOUR)!.fwi)
    }
  })

  it('reads FWI2025 from an unbroken run that starts after the last noon reading', () => {
    const off = daylightOffset(s.lon)
    // 14:00 daylight time on the day before codes start, in hours from March 31 00:00 GMT
    const k0 = startDay * 24 + 14 - off
    const run = computeHourly(
      Array.from({ length: 24 * 30 }, (_, i) => {
        const at = new Date(Date.UTC(s.year, 2, 31) + (k0 + i + off) * 36e5)
        return {
          year: s.year,
          month: at.getUTCMonth() + 1,
          day: at.getUTCDate(),
          hour: at.getUTCHours(),
          T: h.T[k0 + i]!,
          H: h.H[k0 + i]!,
          W: h.W[k0 + i]!,
          R: h.R[k0 + i]!,
        }
      }),
      { lat: s.lat, lon: s.lon, utcOffset: off },
    )
    // 17:00 on the tenth day after codes start
    const i = 10 * 24 + (24 - 14) + COMPARE_HOUR
    expect(cmp[startDay + 10]!.late).toBe(run[i]!.fwi)
  })
})

describe('compareSeason', () => {
  const s = REAL_SEASONS.on2026!
  it('is empty when codes never start', () => {
    expect(compareSeason(read('on2026'), s, 2026, 183).every((c) => c === null)).toBe(true)
  })
  it('leaves the late-afternoon value out when the weather ends early', () => {
    const h = read('on2026')
    const cut = (a: ArrayLike<number>) => Array.from(a).slice(0, 184 * 24)
    const short = { T: cut(h.T), H: cut(h.H), W: cut(h.W), R: cut(h.R) }
    expect(compareSeason(short, { ...s, lon: -121.58 }, 2026, 100)[182]?.late ?? null).toBeNull()
  })
})
