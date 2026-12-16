// #56: a shared link must give back the same setup, and a damaged one must do no harm.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NORMALS, REAL_SEASONS } from '../data/index.ts'
import { useAppStore, type AppState } from './app.ts'
import { fireArea, LAB_START, labFire, NO_OVERRIDES } from './lab.ts'
import { START_SOURCE } from './season.ts'
import { openShared, shareHash } from './share.ts'
import { hasSetup } from './url.ts'

const st = () => useAppStore.getState()
const initial = useAppStore.getInitialState()

/** Back to a fresh page, as when someone else opens the link. */
const fresh = () => {
  useAppStore.setState({ ...initial, live: {} }, true)
  st().loadSource(START_SOURCE)
}
/** Copies a link, starts over, opens it. */
const roundTrip = async () => {
  const hash = shareHash(st())
  fresh()
  expect(hasSetup(hash)).toBe(true)
  expect(await openShared(hash)).toBe('ok')
  return hash
}
const season = (s: AppState) => ({ source: s.source, days: s.days, codes: s.codes, sel: s.sel })

beforeEach(fresh)

describe('a link gives back the same setup', () => {
  it('an edited season, its day, code and view', async () => {
    st().loadSource({ kind: 'real', id: 'lyt2021' })
    st().beginEdit()
    st().setDay(80, { R: 12.5, T: -1.5 })
    st().setDay(95, { W: 41 })
    st().select(95)
    st().setMetric('dc')
    st().setSeasonView('compare')
    const mine = season(st())
    await roundTrip()
    expect(season(st())).toEqual(mine)
    expect(st()).toMatchObject({ mode: 'season', metric: 'dc', seasonView: 'compare', ghost: null })
    // the edits can still be undone
    st().resetEdits()
    expect(st().days[80]).toEqual(st().orig.days[80])
  })

  it.each([
    { kind: 'typical', id: Object.keys(NORMALS)[0]!, seed: 7 },
    { kind: 'made', id: 'heat' },
  ] as const)('a $kind season', async (s) => {
    st().loadSource(s)
    st().select(120)
    const mine = season(st())
    await roundTrip()
    expect(season(st())).toEqual(mine)
  })

  it('a Fire lab fire, with the user’s own weather', async () => {
    st().setMode('lab')
    st().loadSource({ kind: 'real', id: 'fmm2016' })
    st().select(33)
    st().setLab({ fuel: 'O1b', cur: 95, ps: 40, wd: -135, et: 90 })
    st().setOverride('ws', 44)
    st().setOverride('ffmc', 92.5)
    const before = labFire(st())
    await roundTrip()
    expect(labFire(st())).toEqual(before)
    expect(fireArea(labFire(st()).res)).toBe(fireArea(before.res))
    expect(st().ovr).toEqual({ ws: 44, ffmc: 92.5, bui: null })
  })

  it('What drives what', async () => {
    st().setMode('explore')
    st().pickExTopic('fuel')
    st().setExInputs({ ws: 33, ffmc: 91.5, fuel: 'M2' })
    const { exInputs } = st()
    await roundTrip()
    expect(st()).toMatchObject({ mode: 'explore', exTopic: 'fuel', exInputs })
  })

  it('the map day, options and picked fire', async () => {
    st().setMode('danger')
    st().setMapDay(88.6)
    st().setMapSpot(true)
    st().setMapCard({ kind: 'fire', id: 12 })
    await roundTrip()
    expect(st()).toMatchObject({ mode: 'danger', mapDay: 88, mapCard: { kind: 'fire', id: 12 } })
    expect(st().mapOpt).toMatchObject({ spot: true, fires: true })
  })

  it('shares the user’s own setup while an exercise is open, and opening a link closes it', async () => {
    st().setMode('lab')
    st().setLab({ fuel: 'S2' })
    st().openTry()
    st().pickTry('lab', 0)
    const hash = shareHash(st())
    expect(hash).toContain('lab=S2~')
    await openShared(hash)
    st().closeTry()
    expect(st().lab.fuel).toBe('S2')
  })
})

describe('a live season', () => {
  const place = 'Saint-Élie & ~<b>Co</b>, Québec'
  const hours = 186 * 24
  const answer = {
    hourly: {
      time: Array.from({ length: hours }, (_, i) => i),
      temperature_2m: Array.from({ length: hours }, (_, i) => 12 + (i % 24) / 2),
      relative_humidity_2m: Array.from({ length: hours }, () => 45),
      wind_speed_10m: Array.from({ length: hours }, () => 11),
      precipitation: Array.from({ length: hours }, () => 0),
    },
  }
  const live = `#mode=season&lang=en&src=live~46.5~-72.97~210~2021~live_123_2021~${encodeURIComponent(place.replaceAll('~', ' '))}&day=60`

  it('downloads its weather again, and its name comes through as plain text', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify(answer)))
    vi.stubGlobal('fetch', fetch)
    const loading = vi.fn()
    expect(await openShared(live, loading)).toBe('ok')
    expect(loading).toHaveBeenCalledWith('Saint-Élie &  <b>Co</b>, Québec', 2021)
    expect(String((fetch.mock.calls as unknown[][])[0]![0])).toContain(
      'latitude=46.5&longitude=-72.97',
    )
    expect(st().source).toMatchObject({ kind: 'real', id: 'live_123_2021' })
    expect(st().site.elev).toBe(210)
    expect(st().sel).toBe(60)
    const mine = season(st())
    await roundTrip()
    expect(season(st())).toEqual(mine)
    vi.unstubAllGlobals()
  })

  it('says so when the weather can’t be loaded', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new Error('offline')
    })
    expect(await openShared(live)).toBe('failed')
    expect(st().source).toMatchObject(START_SOURCE)
    vi.unstubAllGlobals()
  })
})

describe('a damaged link', () => {
  it.each([
    'src=real~__proto__&day=5',
    'src=real~constructor',
    'src=nope~x',
    'src=typical~nowhere~3',
    'src=live~999~0~0~2021~live_1_2021~X',
    'src=live~50~-100~0~2021~on2026~X',
    'src=real~on2026&day=999&wx=5_x_1_1_1~_~500_1_1_1_1~3_10_200_1_1',
    'src=real~on2026&day=&metric=zzz&view=zzz',
  ])('%s opens the normal app', async (q) => {
    await openShared(`#mode=season&lang=en&${q}`)
    expect(st().source).toMatchObject({ ...START_SOURCE, edited: false })
    expect(st().sel).toBe(REAL_SEASONS.on2026!.focusDay)
    expect(st()).toMatchObject({ metric: 'fwi', seasonView: 'floor' })
    expect(st().codes.every((c) => Number.isFinite(c.fwi))).toBe(true)
  })

  it('keeps the lab on safe values', async () => {
    await openShared('#mode=lab&lang=en&src=real~on2026&lab=ZZ~1~2~3~4~5&ws=1e9&ffmc=NaN&bui=')
    expect(st().lab).toEqual(LAB_START)
    expect(st().ovr).toEqual(NO_OVERRIDES)
  })

  it('leaves a plain mode and language link alone', () => {
    expect(hasSetup('#mode=lab&lang=fr')).toBe(false)
    expect(hasSetup('#lang=fr')).toBe(false)
  })
})
