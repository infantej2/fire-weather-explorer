// Parity tests: the engine must reproduce the legacy app's numbers to 6 decimal places.
// Fixtures come from legacy/index.html via `node scripts/capture-reference.mjs`.
import { describe, expect, it } from 'vitest'
import {
  BRUSHES,
  DANGER_CLASSES,
  FUEL_TYPES,
  MADE_SEASONS,
  applyBrush,
  computeSeason,
  dangerClass,
  dayOfYear,
  madeSeason,
  realSeason,
  runFbp,
  seasonFromSource,
  typicalSeason,
  type BrushKey,
  type DayWeather,
  type FuelType,
  type MadeSeason,
  type Normals,
  type RealSeasonColumns,
  type Site,
} from './index.ts'

// ---- fixtures (typed loosely on purpose: they are legacy output)
const files = import.meta.glob<Record<string, unknown>>('./__fixtures__/*.json', {
  eager: true,
  import: 'default',
})
const fixture = <T>(name: string): T => {
  const f = files[`./__fixtures__/${name}.json`]
  if (!f) throw new Error(`missing fixture ${name}.json: run node scripts/capture-reference.mjs`)
  return f as T
}

interface RealEntry extends RealSeasonColumns {
  year: number
  lat: number
  lon: number
  elev: number
}
interface NormalsEntry extends Normals {
  lat: number
  lon: number
  elev: number
}
const inputs = fixture<{
  real: Record<string, RealEntry>
  normals: Record<string, NormalsEntry>
  madeSite: Site
  dangerClassMax: (number | string)[]
}>('inputs')

type Source =
  | { kind: 'real'; id: string }
  | { kind: 'made'; id: MadeSeason }
  | { kind: 'typical'; id: string; seed: number }
interface SeasonCase {
  source: Source
  year: number
  site: Site
  startDay: number
  days: DayWeather[]
  codes: (Record<string, number | boolean> & { dangerClass: number })[]
}
const { seasons } = fixture<{ seasons: SeasonCase[] }>('seasons')

interface FbpCase {
  input: {
    day: number
    fuel: FuelType
    ffmc: number
    bui: number
    ws: number
    flat: boolean
    et: number
    site: Site
    jd: number
    pc: number
    cur: number
    ps: number
    wd: number
  }
  output: Record<string, number | string>
}
const { cases: fbpCases } = fixture<{ cases: FbpCase[] }>('fbp')
const { cases: dangerCases } = fixture<{ cases: { fwi: number | string; dangerClass: number }[] }>(
  'danger',
)
const { cases: brushCases } = fixture<{
  cases: { brush: BrushKey; input: DayWeather; output: DayWeather }[]
}>('brushes')

// ---- comparison to 6 decimal places, with NaN/Infinity stored as strings in the fixtures
const decode = (v: unknown): unknown =>
  v === 'NaN' ? NaN : v === 'Infinity' ? Infinity : v === '-Infinity' ? -Infinity : v
function expectSame(actual: unknown, expected: unknown, where: string): void {
  const e = decode(expected)
  if (typeof e === 'number') {
    expect(typeof actual, where).toBe('number')
    const a = actual as number
    if (!Number.isFinite(e))
      expect(
        Object.is(a, e) || (Number.isNaN(a) && Number.isNaN(e)),
        `${where}: ${a} vs ${e}`,
      ).toBe(true)
    else expect(Math.abs(a - e), `${where}: ${a} vs ${e}`).toBeLessThan(5e-7)
  } else {
    expect(actual, where).toEqual(e)
  }
}
function expectSameObject(actual: object, expected: Record<string, unknown>, where: string): void {
  const a = actual as Record<string, unknown>
  expect(Object.keys(a).sort(), `${where}: keys`).toEqual(Object.keys(expected).sort())
  for (const k of Object.keys(expected)) expectSame(a[k], expected[k], `${where}.${k}`)
}

const label = (s: Source) =>
  s.kind === 'typical' ? `typical ${s.id} #${s.seed}` : `${s.kind} ${s.id}`

function buildDays(s: Source): DayWeather[] {
  if (s.kind === 'real') return realSeason(inputs.real[s.id]!)
  if (s.kind === 'made') return madeSeason(s.id)
  return typicalSeason(inputs.normals[s.id]!, s.seed)
}

describe('fixtures', () => {
  it('cover every bundled season and every fuel type', () => {
    const real = Object.keys(inputs.real)
    const normals = Object.keys(inputs.normals)
    expect(
      seasons
        .filter((s) => s.source.kind === 'real')
        .map((s) => s.source.id)
        .sort(),
    ).toEqual(real.sort())
    expect(
      seasons
        .filter((s) => s.source.kind === 'made')
        .map((s) => s.source.id)
        .sort(),
    ).toEqual([...MADE_SEASONS].sort())
    for (const id of normals)
      expect(seasons.some((s) => s.source.kind === 'typical' && s.source.id === id)).toBe(true)
    expect([...new Set(fbpCases.map((c) => c.input.fuel))].sort()).toEqual([...FUEL_TYPES].sort())
    expect([...new Set(brushCases.map((c) => c.brush))].sort()).toEqual(Object.keys(BRUSHES).sort())
  })
})

describe('season weather matches legacy', () => {
  it.each(seasons.map((s) => [label(s.source), s] as const))('%s', (_name, s) => {
    const days = buildDays(s.source)
    expect(days).toHaveLength(s.days.length)
    days.forEach((d, i) =>
      expectSameObject(d, s.days[i] as unknown as Record<string, unknown>, `day ${i}`),
    )
  })
})

describe('FWI codes match legacy', () => {
  it.each(seasons.map((s) => [label(s.source), s] as const))('%s', (_name, s) => {
    const { startDay, codes } = computeSeason(s.days, { lat: s.site.lat, year: s.year })
    expect(startDay).toBe(s.startDay)
    expect(codes).toHaveLength(s.codes.length)
    codes.forEach((c, i) => {
      const { dangerClass: cls, ...expected } = s.codes[i]!
      expectSameObject(c, expected, `day ${i}`)
      expect(dangerClass(c.fwi), `day ${i} danger class`).toBe(cls)
    })
  })
})

describe('FBP matches legacy', () => {
  const fbpLabel = (c: FbpCase) => {
    const i = c.input
    return [
      i.fuel,
      `ffmc ${i.ffmc} bui ${i.bui} ws ${i.ws}`,
      i.flat ? 'flat' : `${i.ps}% slope`,
      `${i.et} min`,
      `wind ${i.wd}°`,
      `day ${i.day}`,
      `pc ${i.pc} cur ${i.cur}`,
      `site ${i.site.lat},${i.site.lon}`,
    ].join(' · ')
  }
  it.each(fbpCases.map((c) => [fbpLabel(c), c] as const))('%s', (_name, c) => {
    const i = c.input
    expect(dayOfYear(2026, i.day)).toBe(i.jd)
    const out = runFbp({
      fuel: i.fuel,
      ffmc: i.ffmc,
      bui: i.bui,
      ws: i.ws,
      windDir: i.wd,
      slope: i.flat ? 0 : i.ps,
      site: i.site,
      jd: i.jd,
      pc: i.pc,
      cur: i.cur,
      et: i.et,
    })
    expectSameObject(out, c.output, i.fuel)
  })
})

describe('brushes match legacy', () => {
  it.each(brushCases.map((c) => [c.brush, c] as const))('%s', (_name, c) => {
    expectSameObject(
      applyBrush(c.input, c.brush),
      c.output as unknown as Record<string, unknown>,
      c.brush,
    )
  })
})

describe('season sources match legacy seasonFor', () => {
  it.each(seasons.map((s) => [label(s.source), s] as const))('%s', (_name, s) => {
    const season = seasonFromSource(s.source, {
      real: inputs.real,
      normals: inputs.normals,
      madeSite: inputs.madeSite,
    })
    expect(season.year).toBe(s.year)
    expect(season.site).toEqual(s.site)
    // Compared numerically: JSON stores the legacy -0 values as 0.
    expect(season.days).toHaveLength(s.days.length)
    season.days.forEach((d, i) =>
      expectSameObject(d, s.days[i] as unknown as Record<string, unknown>, `day ${i}`),
    )
  })
})

describe('danger class at the bounds matches legacy', () => {
  it.each(dangerCases.map((c) => [String(c.fwi), c] as const))('FWI %s', (_name, c) => {
    expect(dangerClass(decode(c.fwi) as number)).toBe(c.dangerClass)
  })
})

describe('danger classes match legacy thresholds', () => {
  it('has the same upper bounds', () => {
    expect(DANGER_CLASSES.map((c) => c.max)).toEqual(inputs.dangerClassMax.map((v) => decode(v)))
  })
})
