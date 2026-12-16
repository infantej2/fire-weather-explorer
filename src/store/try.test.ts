// #44: every right answer must be the engine's result for that scene, and the user's work must
// survive the exercise.
import { beforeEach, describe, expect, it } from 'vitest'
import { shownFire } from '../components/lab.ts'
import { TRY_STRINGS } from '../i18n/try.ts'
import { useAppStore } from './app.ts'
import { dangerClass, runFbp, dayOfYear } from '../engine/index.ts'
import { fireArea, LAB_START, labFire, NO_OVERRIDES } from './lab.ts'
import { START_SOURCE } from './season.ts'
import { LAB_TRIES, nearest, SCENE, SEASON_TRIES, TRY_ORDER } from './try.ts'

const st = () => useAppStore.getState()

beforeEach(() => {
  st().closeTry()
  st().loadSource(START_SOURCE)
  useAppStore.setState({
    lab: { ...LAB_START },
    ovr: { ...NO_OVERRIDES },
    tryAt: { season: 0, lab: 0 },
  })
})

describe('Fire lab answers', () => {
  it('reads the numbers the lab itself shows after the change', () => {
    st().openTry()
    const read = { ros: 'ros', hfi: 'hfi' } as const
    TRY_ORDER.lab.forEach((k) => {
      const { before, after, right } = LAB_TRIES[k].result()
      const value = () => {
        const { res } = labFire(st())
        return k === 'time' ? fireArea(res) : res[k === 'grass' ? read.hfi : read.ros]
      }
      expect(value()).toBe(before)
      st().pickTry('lab', 0)
      expect(value()).toBe(after)
      expect(right).toBeGreaterThanOrEqual(0)
      st().nextTry('lab')
    })
    expect(st().tryAt.lab).toBe(0)
  })

  it('matches a direct FBP call for the aspen question', () => {
    const run = (fuel: 'C2' | 'D1') =>
      runFbp({
        fuel,
        ffmc: SCENE.codes[SCENE.sel]!.ffmc,
        bui: SCENE.codes[SCENE.sel]!.bui,
        ws: SCENE.days[SCENE.sel]!.W,
        windDir: 0,
        slope: 15,
        site: SCENE.site,
        jd: dayOfYear(SCENE.year, SCENE.sel),
        pc: 50,
        cur: 80,
        et: 60,
      }).ros
    const r = LAB_TRIES.aspen.result()
    expect([r.before, r.after]).toEqual([run('C2'), run('D1')])
  })

  // the words of each explanation hold only while these stay true
  it('agrees with what the explanations say', () => {
    const r = (k: keyof typeof LAB_TRIES) => LAB_TRIES[k].result()
    expect(r('aspen').after / r('aspen').before).toBeLessThan(0.25)
    expect(r('wind').after / r('wind').before).toBeCloseTo(2, 0)
    expect(r('downhill').after / r('downhill').before).toBeCloseTo(0.5, 1)
    expect(r('time').after / r('time').before).toBeGreaterThan(4)
    expect(r('grass').after / r('grass').before).toBeCloseTo(0.1, 1)
    expect(TRY_ORDER.lab.map((k) => r(k).right)).toEqual([2, 1, 1, 1, 2])
    // grass: "the front moves a little faster"
    const ros = (fuel: 'C2' | 'O1b') => {
      useAppStore.setState({ lab: { ...LAB_START, fuel } })
      return labFire(st()).res.ros
    }
    st().openTry()
    expect(ros('O1b') / ros('C2')).toBeGreaterThan(1.1)
    expect(ros('O1b') / ros('C2')).toBeLessThan(1.4)
  })
})

describe('Fire lab picture', () => {
  it('draws the fire before and after at one scale that fits both', () => {
    st().setMode('lab')
    st().openTry()
    const before = shownFire(st())
    expect(before.E).toBeGreaterThanOrEqual(labFire(st()).E)
    st().pickTry('lab', 0)
    const after = shownFire(st())
    expect(after.E).toBe(before.E)
    expect(after.E).toBeGreaterThanOrEqual(labFire(st()).E)
    st().closeTry()
    expect(shownFire(st()).E).toBe(labFire(st()).E)
  })
})

describe('Season answers', () => {
  it('reads the codes the season itself shows after the change', () => {
    st().openTry()
    const code = { rain: 'fwi', deep: 'dc', drizzle: 'ffmc', gust: 'fwi', recover: 'dc' } as const
    TRY_ORDER.season.forEach((k) => {
      st().pickTry('season', 0)
      expect(st().source.edited).toBe(false)
      expect(st().codes[st().sel]![code[k]]).toBe(SEASON_TRIES[k].result().after)
      st().nextTry('season')
    })
  })

  it('agrees with what the questions and explanations say', () => {
    const r = (k: keyof typeof SEASON_TRIES) => SEASON_TRIES[k].result()
    // "Still Very high" is an option, so the day must start there
    expect(r('rain').extra).toBe(3)
    expect(dangerClass(r('rain').after)).toBe(1)
    expect(1 - r('deep').after / r('deep').before).toBeCloseTo(0.1, 1)
    expect(r('drizzle').extra).toBe(1)
    expect(r('gust').after / r('gust').before).toBeCloseTo(1.5, 0)
    expect(r('recover').extra).toBeGreaterThan(30)
    expect(TRY_ORDER.season.map((k) => r(k).right)).toEqual([2, 2, 0, 1, 2])
  })
})

describe('the exercise borrows the app and gives it back', () => {
  it('restores an edited season, the day, and the lab setup', () => {
    st().loadSource({ kind: 'made', id: 'heat' })
    st().select(80)
    st().beginEdit()
    st().setDay(80, { R: 12 })
    st().setLab({ fuel: 'S2', ps: 40 })
    st().setOverride('ws', 33)
    const pick = () => {
      const { source, days, codes, sel, undo, ghost, lab, ovr, year, site } = st()
      return { source, days, codes, sel, undo, ghost, lab, ovr, year, site }
    }
    const mine = pick()
    st().openTry()
    expect(st().source).toMatchObject({ ...START_SOURCE, edited: false })
    expect(st().ovr).toEqual(NO_OVERRIDES)
    st().pickTry('season', 1)
    st().nextTry('season')
    st().closeTry()
    expect(pick()).toEqual(mine)
    expect(st().trySaved).toBeNull()
  })

  it('keeps the first guess', () => {
    st().openTry()
    st().pickTry('lab', 0)
    st().pickTry('lab', 2)
    expect(st().tryPick).toBe(0)
  })
})

describe('question text', () => {
  it('has three options and two bars for every question, in both languages', () => {
    for (const t of Object.values(TRY_STRINGS))
      for (const q of Object.values(t.q)) {
        expect(q.options).toHaveLength(3)
        expect(new Set(q.options).size).toBe(3)
        expect(q.bars).toHaveLength(2)
      }
  })
  it('picks the closest target by ratio', () => {
    expect(nearest(0.17, [1, 0.5, 0.17])).toBe(2)
    expect(nearest(0.8, [1, 0.5, 0.17])).toBe(0)
    expect(nearest(2.03, [1, 2, 5])).toBe(1)
  })
})
