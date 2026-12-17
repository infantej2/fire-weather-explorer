// FWI2025 must reproduce the result files NRCan publishes with cffdrs-ng, to their 4 decimals.
// The CSVs are unchanged copies: see docs/decisions/fwi2025-port.md.
import { describe, expect, it } from 'vitest'
import dailyCsv from './__fixtures__/fwi2025/PRF2007_standard_daily_summaries.csv?raw'
import hourlyCsv from './__fixtures__/fwi2025/PRF2007_standard_hourly_FWI.csv?raw'
import { computeHourly, summarizeDays, type HourCodes, type HourWeather } from './fwi2025.ts'

type Row = Record<string, string>
function parse(csv: string): Row[] {
  const [head, ...lines] = csv.trim().split(/\r?\n/)
  const keys = head!.split(',')
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [keys[i]!, v])))
}
const num = (r: Row, k: string): number => {
  const v = Number(r[k])
  if (r[k] === undefined || Number.isNaN(v)) throw new Error(`no number in column ${k}`)
  return v
}

/** Half of the last published decimal, plus room for floating-point noise. */
const TOLERANCE = 0.5e-4 + 1e-9

/** Largest difference in each column, for the columns that miss the tolerance. */
function misses<T>(got: readonly T[], want: readonly Row[], columns: Record<string, keyof T>) {
  const bad: Record<string, number> = {}
  for (const [csv, key] of Object.entries(columns)) {
    const worst = Math.max(...want.map((r, i) => Math.abs(Number(got[i]![key]) - num(r, csv))))
    if (!(worst <= TOLERANCE)) bad[csv] = worst
  }
  return bad
}

const rows = parse(hourlyCsv)
const days = parse(dailyCsv)
const hours = rows.map((r): HourWeather => ({
  year: num(r, 'yr'),
  month: num(r, 'mon'),
  day: num(r, 'day'),
  hour: num(r, 'hr'),
  T: num(r, 'temp'),
  H: num(r, 'rh'),
  W: num(r, 'ws'),
  R: num(r, 'prec'),
}))
const site = {
  lat: num(rows[0]!, 'lat'),
  lon: num(rows[0]!, 'long'),
  utcOffset: num(rows[0]!, 'timezone'),
}
const codes = computeHourly(hours, site)
const clock = (h: number): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(h))}:${pad(Math.floor((h % 1) * 60))}`
}

describe('FWI2025 against the published Petawawa 2007 results', () => {
  it('matches every hourly column', () => {
    expect(rows).toHaveLength(2623)
    expect(codes).toHaveLength(rows.length)
    expect(
      misses(codes, rows, {
        percent_cured: 'cured',
        solrad: 'solrad',
        sunrise: 'sunrise',
        sunset: 'sunset',
        mcffmc: 'mcffmc',
        ffmc: 'ffmc',
        dmc: 'dmc',
        dc: 'dc',
        isi: 'isi',
        bui: 'bui',
        fwi: 'fwi',
        dsr: 'dsr',
        mcgfmc_matted: 'mcgfmcMatted',
        mcgfmc_standing: 'mcgfmcStanding',
        gfmc: 'gfmc',
        gsi: 'gsi',
        gfwi: 'gfwi',
      }),
    ).toEqual({})
  })

  it('matches every daily column', () => {
    // the published daily file was made from hourly results already rounded to 4 decimals
    const rounded = codes.map(
      (c) =>
        Object.fromEntries(
          Object.entries(c).map(([k, v]) => [k, Math.round(v * 1e4) / 1e4]),
        ) as unknown as HourCodes,
    )
    const got = summarizeDays(hours, rounded)
    expect(days).toHaveLength(109)
    expect(got).toHaveLength(days.length)
    expect(
      misses(got, days, {
        yr: 'year',
        mon: 'month',
        day: 'day',
        peak_hr: 'peakHour',
        duration: 'duration',
        ffmc: 'ffmc',
        dmc: 'dmc',
        dc: 'dc',
        isi: 'isi',
        bui: 'bui',
        fwi: 'fwi',
        dsr: 'dsr',
        gfmc: 'gfmc',
        gsi: 'gsi',
        gfwi: 'gfwi',
        ws_smooth: 'windSmooth',
        isi_smooth: 'isiSmooth',
        gsi_smooth: 'gsiSmooth',
      }),
    ).toEqual({})
    expect(got.map((d) => [clock(d.sunrise), clock(d.sunset)])).toEqual(
      days.map((r) => [r.sunrise, r.sunset]),
    )
  })
})

describe('FWI2025 input checks', () => {
  it('refuses a missing hour', () => {
    expect(() => computeHourly([hours[0]!, hours[2]!], site)).toThrow(/follow each other/)
  })
  it('refuses humidity over 100 %', () => {
    expect(() => computeHourly([{ ...hours[0]!, H: 101 }], site)).toThrow(/out of range/)
  })
  it('returns nothing for no hours', () => {
    expect(computeHourly([], site)).toEqual([])
    expect(summarizeDays([], [])).toEqual([])
  })
})

describe('FWI2025 stays away from the Fire lab', () => {
  const sources = import.meta.glob<string>('../**/*.{ts,tsx}', {
    eager: true,
    query: '?raw',
    import: 'default',
  })
  /** Every module a file reaches through relative imports, itself included. */
  function reach(file: string, seen = new Set<string>()): Set<string> {
    if (seen.has(file)) return seen
    seen.add(file)
    const text = sources[file]
    if (text === undefined) return seen
    // type-only imports are erased from the built app, so they don't count
    const code = text.replace(/^(?:import|export) type [^'"]*['"][^'"]+['"]/gm, '')
    for (const m of code.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const url = new URL(m[1]!, new URL(file, 'file:///src/engine/'))
      const path = url.pathname.replace('/src/', '')
      reach(path.startsWith('engine/') ? `./${path.slice(7)}` : `../${path}`, seen)
    }
    return seen
  }
  it.each(['./fbp.ts', './index.ts', '../store/lab.ts', '../components/organisms/LabView.tsx'])(
    '%s does not reach it',
    (file) => {
      const all = reach(file)
      expect(sources[file]).toBeDefined()
      expect(all.has('./fwi2025.ts')).toBe(false)
      if (file !== './fbp.ts') expect(all.has('./fbp.ts')).toBe(true)
    },
  )

  it('would notice: the comparison view does reach it', () => {
    expect(reach('../components/organisms/CompareView.tsx').has('./fwi2025.ts')).toBe(true)
  })
})
