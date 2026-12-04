import { beforeEach, describe, expect, it } from 'vitest'
import { dayOfYear, FUEL_TYPES, runFbp } from '../engine/index.ts'
import { useAppStore } from './app.ts'
import {
  COMPARE_ET,
  compareFuels,
  dayValues,
  effective,
  fireArea,
  isLabCustom,
  LAB_MAX_ET,
  LAB_START,
  labFire,
  NO_OVERRIDES,
  plotScale,
  runLab,
} from './lab.ts'
import { START_SOURCE } from './season.ts'

const st = () => useAppStore.getState()

beforeEach(() => {
  st().loadSource(START_SOURCE)
  useAppStore.setState({ mode: 'lab', lab: { ...LAB_START }, ovr: { ...NO_OVERRIDES } })
})

describe('lab store', () => {
  it('opens on the legacy setup: C-2, 50 % conifer, 80 % curing, 15 % slope, wind uphill, 60 min', () => {
    expect(st().lab).toEqual({ fuel: 'C2', pc: 50, cur: 80, ps: 15, wd: 0, et: 60 })
    expect(st().ovr).toEqual({ ws: null, ffmc: null, bui: null })
    expect(isLabCustom(st())).toBe(false)
    expect(st().growing).toBe(false)
  })

  it('takes wind from the selected day and FFMC and BUI from its codes', () => {
    const { sel, days, codes } = st()
    expect(dayValues(st())).toEqual({
      ws: days[sel]!.W,
      ffmc: codes[sel]!.ffmc,
      bui: codes[sel]!.bui,
    })
    st().select(sel + 5)
    expect(effective(st(), 'ws')).toBe(st().days[sel + 5]!.W)
  })

  it('uses the user’s own values until they are put back', () => {
    st().setOverride('ffmc', 94.5)
    expect(effective(st(), 'ffmc')).toBe(94.5)
    expect(effective(st(), 'bui')).toBe(dayValues(st()).bui)
    expect(isLabCustom(st())).toBe(true)
    // the override stays when the day changes, as in legacy
    st().step(1)
    expect(effective(st(), 'ffmc')).toBe(94.5)
    st().clearOverrides()
    expect(isLabCustom(st())).toBe(false)
    expect(effective(st(), 'ffmc')).toBe(dayValues(st()).ffmc)
  })

  it('setLab changes only the given fields', () => {
    st().setLab({ fuel: 'M1', pc: 25 })
    expect(st().lab).toEqual({ ...LAB_START, fuel: 'M1', pc: 25 })
  })

  it('runs FBP with the season site, day of year and lab setup (legacy run)', () => {
    st().setLab({ fuel: 'M2', pc: 30, ps: 40, wd: -45, et: 33 })
    st().setOverride('ws', 25)
    const s = st()
    const want = runFbp({
      fuel: 'M2',
      ffmc: s.codes[s.sel]!.ffmc,
      bui: s.codes[s.sel]!.bui,
      ws: 25,
      windDir: -45,
      slope: 40,
      site: s.site,
      jd: dayOfYear(s.year, s.sel),
      pc: 30,
      cur: 80,
      et: 33,
    })
    expect(runLab(s, 'M2', 33, false)).toEqual(want)
    // flat ground drops only the slope
    const flat = runLab(s, 'M2', 33, true)
    st().setLab({ ps: 0 })
    expect(flat).toEqual(runLab(st(), 'M2', 33, false))
  })

  it('sizes the plot for the fire at two hours, never under 150 m (legacy E)', () => {
    expect(plotScale({ dh: 0, df: 0, db: 0 })).toBe(150)
    expect(plotScale({ dh: 600, df: 100, db: 10 })).toBe(400)
    expect(plotScale({ dh: 300, df: 400, db: 10 })).toBe(500)
    expect(plotScale({ dh: 300, df: 100, db: 300 })).toBe(1000)
    const { res, E } = labFire(st())
    expect(res).toEqual(runLab(st(), 'C2', 60, false))
    expect(E).toBe(plotScale(runLab(st(), 'C2', LAB_MAX_ET, false)))
  })

  it('reports the ellipse area in hectares', () => {
    expect(fireArea({ dh: 300, db: 100, df: 50 })).toBeCloseTo((Math.PI * 200 * 50) / 1e4)
  })

  it('compares every fuel on flat ground after an hour (legacy fuelList)', () => {
    const rows = compareFuels(st())
    expect(rows.map((r) => r.fuel)).toEqual([...FUEL_TYPES])
    const o1a = runLab(st(), 'O1a', COMPARE_ET, true)
    expect(rows.find((r) => r.fuel === 'O1a')).toEqual({ fuel: 'O1a', ros: o1a.ros, ft: o1a.ft })
  })
})
