// @vitest-environment node
// Schema tests for every data file, plus parity with the legacy app.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MADE_SEASONS, SEASON_DAYS, seasonFromSource } from '../engine/index.ts'
import en from '../i18n/seasons.en.json'
import fr from '../i18n/seasons.fr.json'
import {
  DEFAULT_ELEVATION,
  LiveSeasonError,
  MADE_SITE,
  NORMALS,
  REAL_SEASONS,
  SEASON_DATA,
  filterPlaces,
  hourlyToSeason,
  liveSeasonId,
  type Hourly,
  type Place,
} from './index.ts'
import {
  FWI_NO_DATA,
  fwiAt,
  fwiCell,
  loadBaseMap,
  loadFwiGrid,
  loadHotspots,
  loadReportedFires,
  type FetchBytes,
} from './map/index.ts'

const readAsset: FetchBytes = async (url) =>
  new Uint8Array(fs.readFileSync(path.join(process.cwd(), url.replace(/^\//, '').split('?')[0]!)))

const fixtures = import.meta.glob<Record<string, unknown>>('../engine/__fixtures__/*.json', {
  eager: true,
  import: 'default',
})
const legacyInputs = fixtures['../engine/__fixtures__/inputs.json'] as {
  real: Record<string, Record<string, unknown>>
  normals: Record<string, Record<string, unknown>>
  madeSite: unknown
}
const legacyLive = fixtures['../engine/__fixtures__/live.json'] as {
  places: { response: unknown; places: Place[] }[]
  seasons: {
    place: Place
    year: number
    response: { hourly: Hourly }
    result: { error: string } | { T: number[]; H: number[]; W: number[]; R: number[]; id: string }
  }[]
}

const isInt = (v: unknown) => Number.isInteger(v)
const allNumbers = (a: readonly unknown[]) =>
  a.every((v) => typeof v === 'number' && Number.isFinite(v))

describe('seasons/real.json', () => {
  const ids = Object.keys(REAL_SEASONS)
  it('has the five bundled seasons', () => expect(ids.length).toBe(5))
  it.each(ids)('%s matches the schema', (id) => {
    const s = REAL_SEASONS[id]!
    expect(isInt(s.year) && s.year >= 1980 && s.year <= 2030).toBe(true)
    expect(Math.abs(s.lat)).toBeLessThanOrEqual(90)
    expect(Math.abs(s.lon)).toBeLessThanOrEqual(180)
    expect(typeof s.elev).toBe('number')
    for (const d of [s.fireDay, s.focusDay])
      expect(isInt(d) && d >= 0 && d < SEASON_DAYS).toBe(true)
    for (const col of [s.T, s.H, s.W, s.R]) {
      expect(col).toHaveLength(SEASON_DAYS)
      expect(allNumbers(col)).toBe(true)
    }
    expect(s.H.every((v) => v >= 0 && v <= 100)).toBe(true)
    expect(s.W.every((v) => v >= 0)).toBe(true)
    expect(s.R.every((v) => v >= 0)).toBe(true)
    expect(s.T.every((v) => v > -40 && v < 50)).toBe(true)
  })
  it.each(ids)('%s has the same numbers as the legacy app', (id) => {
    const { place, note, fireLabel, ...legacy } = legacyInputs.real[id]!
    void place
    void note
    void fireLabel
    const { focusDay, ...ours } = REAL_SEASONS[id]!
    expect(isInt(focusDay)).toBe(true)
    expect(ours).toEqual(legacy)
  })
})

describe('seasons/normals.json', () => {
  const ids = Object.keys(NORMALS)
  const monthDays = [30, 31, 30, 31, 31, 30]
  it.each(ids)('%s matches the schema', (id) => {
    const n = NORMALS[id]!
    expect(n.station.length).toBeGreaterThan(0)
    expect(Math.abs(n.lat)).toBeLessThanOrEqual(90)
    for (const col of [n.Tx, n.P, n.Pd, n.RH]) {
      expect(col).toHaveLength(6)
      expect(allNumbers(col)).toBe(true)
    }
    n.Pd.forEach((v, m) => expect(v > 0 && v <= monthDays[m]!).toBe(true))
    expect(n.P.every((v) => v > 0)).toBe(true)
    expect(n.RH.every((v) => v > 0 && v <= 100)).toBe(true)
  })
  it.each(ids)('%s has the same numbers as the legacy app', (id) => {
    const { place, ...legacy } = legacyInputs.normals[id]!
    void place
    expect(NORMALS[id]).toEqual(legacy)
  })
  it('made-site.json matches the legacy app', () =>
    expect(MADE_SITE).toEqual(legacyInputs.madeSite))
})

describe('season data feeds the engine', () => {
  it('builds every real, invented and typical season', () => {
    for (const id of Object.keys(REAL_SEASONS))
      expect(seasonFromSource({ kind: 'real', id }, SEASON_DATA).days).toHaveLength(SEASON_DAYS)
    for (const id of MADE_SEASONS)
      expect(seasonFromSource({ kind: 'made', id }, SEASON_DATA).days).toHaveLength(SEASON_DAYS)
    for (const id of Object.keys(NORMALS))
      expect(seasonFromSource({ kind: 'typical', id, seed: 1 }, SEASON_DATA).days).toHaveLength(
        SEASON_DAYS,
      )
  })
})

describe('i18n season strings', () => {
  it('EN and FR have the same keys', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' ? keys(v).map((s) => `${k}.${s}`) : [k],
      )
    expect(keys(fr).sort()).toEqual(keys(en).sort())
  })
  it('name every season and place', () => {
    for (const lang of [en, fr]) {
      expect(Object.keys(lang.real).sort()).toEqual(Object.keys(REAL_SEASONS).sort())
      expect(Object.keys(lang.normals).sort()).toEqual(Object.keys(NORMALS).sort())
      expect(Object.keys(lang.made).sort()).toEqual([...MADE_SEASONS].sort())
      for (const r of Object.values(lang.real))
        for (const t of [r.place, r.note, r.fireLabel]) expect(t.length).toBeGreaterThan(0)
    }
  })
})

describe('map/basemap.json', () => {
  it('matches the schema', async () => {
    const m = await loadBaseMap()
    expect(m.ids).toEqual([
      'AB',
      'BC',
      'MB',
      'NB',
      'NL',
      'NS',
      'NT',
      'NU',
      'ON',
      'PE',
      'QC',
      'SK',
      'YT',
    ])
    expect(m.prov).toHaveLength(m.ids.length)
    const rings = [...m.prov.flat(), ...m.other, ...m.lakes]
    expect(rings.length).toBeGreaterThan(200)
    for (const r of rings) {
      expect(r.length % 2).toBe(0)
      expect(r.length).toBeGreaterThanOrEqual(6)
      expect(r.every(isInt)).toBe(true)
    }
  })
})

describe('map/fires-2026.json', () => {
  it('matches the schema', async () => {
    const f = await loadReportedFires()
    expect(f.columns).toEqual(['lat', 'lon', 'hectares', 'startDayOfYear', 'cause', 'agency'])
    expect(f.rows.length).toBeGreaterThan(100)
    for (const [lat, lon, ha, doy, cause, agency] of f.rows) {
      expect(lat > 41 && lat < 84).toBe(true)
      expect(lon > -142 && lon < -52).toBe(true)
      expect(ha).toBeGreaterThan(0)
      expect(isInt(doy) && doy >= 1 && doy <= 366).toBe(true)
      expect(['N', 'H', 'U']).toContain(cause)
      expect(agency).toMatch(/^[A-Z]{2,3}$/)
    }
  })
})

describe('map/hotspots', () => {
  it('meta and decoded blocks match the schema', async () => {
    const h = await loadHotspots(readAsset)
    const { N, nc, roots } = h.meta
    expect(N).toBe(78470)
    expect(roots).toHaveLength(nc * 3)
    expect(roots.every(isInt)).toBe(true)
    for (const col of [h.x, h.y, h.first, h.last, h.cluster]) expect(col).toHaveLength(N)
    for (let i = 0; i < N; i++) {
      expect(h.first[i]! <= h.last[i]! && h.last[i]! < SEASON_DAYS).toBe(true)
      expect(h.cluster[i]!).toBeLessThan(nc)
    }
  })
})

describe('map/fwi-grid', () => {
  it('meta and decoded grid match the schema', async () => {
    const g = await loadFwiGrid(readAsset)
    const { nx, ny, days, miss } = g.meta
    expect(days).toBe(SEASON_DAYS)
    expect(g.values).toHaveLength(nx * ny * days)
    // A missing day holds no data anywhere.
    for (const d of miss) {
      const day = g.values.subarray(d * nx * ny, (d + 1) * nx * ny)
      expect(day.every((v) => v === FWI_NO_DATA)).toBe(true)
    }
    // Some cells have data. Values are whole FWI (extreme days pass 150) or the no-data marker.
    const seen = new Set(g.values)
    expect(seen.has(0) && seen.has(FWI_NO_DATA)).toBe(true)
    expect(Math.max(...[...seen].filter((v) => v !== FWI_NO_DATA))).toBeGreaterThan(100)
    expect(g.values.some((v) => v !== FWI_NO_DATA)).toBe(true)
  })
  it('looks up cells like the legacy map', async () => {
    const g = await loadFwiGrid(readAsset)
    const m = g.meta
    expect(fwiCell(m, m.x0, m.y0)).toBe(0)
    expect(fwiCell(m, m.x0 - 1, m.y0)).toBe(-1)
    expect(fwiCell(m, m.x0 + m.nx * m.G, m.y0)).toBe(-1)
    expect(fwiCell(m, m.x0 + 2 * m.G + 0.5, m.y0 + 3 * m.G)).toBe(3 * m.nx + 2)
    expect(fwiAt(null, 0, 0, 0)).toBe(FWI_NO_DATA)
    expect(fwiAt(g, 10, m.x0 - 50, m.y0)).toBe(FWI_NO_DATA)
    expect(fwiAt(g, 10, m.x0 + 5 * m.G, m.y0 + 7 * m.G)).toBe(
      g.values[10 * m.nx * m.ny + 7 * m.nx + 5],
    )
  })
})

describe('live weather matches the legacy app', () => {
  it.each(legacyLive.places.map((c, i) => [i, c] as const))('place filter, case %i', (_i, c) => {
    expect(filterPlaces(c.response)).toEqual(c.places)
  })
  it.each(legacyLive.seasons.map((c) => [`${c.place.name} ${c.year}`, c] as const))(
    'season %s',
    (_n, c) => {
      const r = c.result
      if ('error' in r) {
        expect(() => hourlyToSeason(c.response.hourly, c.place.longitude)).toThrow(LiveSeasonError)
        try {
          hourlyToSeason(c.response.hourly, c.place.longitude)
        } catch (e) {
          expect((e as LiveSeasonError).reason).toBe(r.error)
        }
        return
      }
      const days = hourlyToSeason(c.response.hourly, c.place.longitude)
      // `+ 0` turns -0 into 0: JSON stores the legacy -0 values as 0.
      expect(days.map((d) => d.T + 0)).toEqual(r.T)
      expect(days.map((d) => d.H + 0)).toEqual(r.H)
      expect(days.map((d) => d.W + 0)).toEqual(r.W)
      expect(days.map((d) => d.R + 0)).toEqual(r.R)
      expect(liveSeasonId(c.place, c.year)).toBe(r.id)
    },
  )
  it('defaults elevation like the legacy app', () => expect(DEFAULT_ELEVATION).toBe(300))
})
