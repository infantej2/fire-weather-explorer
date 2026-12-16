import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { beforeEach, describe, expect, test } from 'vitest'
import { decodeHourly } from '../data/hourly/index.ts'
import { compareSeason } from '../engine/compare.ts'
import { dangerClass } from '../engine/index.ts'
import { useAppStore } from './app.ts'
import { LESSON_STEPS, pickNights, QUIET_DAY, showStep } from './lesson.ts'
import { shareHash } from './share.ts'
import { LAB_TRIES, SCENE, SEASON_TRIES } from './try.ts'

const get = useAppStore.getState
const start = useAppStore.getInitialState()
beforeEach(() => useAppStore.setState(start, true))

describe('what the lesson says is what the engine gives', () => {
  test('the first day is Very high and the quiet day is Low', () => {
    expect(dangerClass(SCENE.codes[SCENE.sel]!.fwi)).toBe(3)
    expect(dangerClass(SCENE.codes[QUIET_DAY]!.fwi)).toBe(0)
  })

  test('one wet day calms the surface and leaves the deep layer dry', () => {
    const rain = SEASON_TRIES.rain.result()
    const deep = SEASON_TRIES.deep.result()
    expect(rain.after).toBeLessThan(rain.before / 2)
    expect(deep.after).toBeGreaterThan(deep.before * 0.8)
  })

  test('the two fires of step 4 burn very differently on one day', () => {
    const { before, after } = LAB_TRIES.aspen.result()
    expect(after).toBeLessThan(before / 4)
  })

  test('one night calms down and one stays active', () => {
    const file = inflateRawSync(readFileSync('src/data/hourly/on2026.bin'))
    const first = SCENE.codes.findIndex((c) => !c.pre)
    const days = compareSeason(decodeHourly(file), SCENE.site, SCENE.year, first)
    const { calm, busy } = pickNights(days)
    expect(calm.night).toBeLessThan(calm.late / 3)
    // still as high in the night as the lesson's "Very high" day
    expect(busy.night).toBeGreaterThan(SCENE.codes[SCENE.sel]!.fwi)
    for (const n of [calm, busy]) {
      const hours = days[n.day]!.hours
      expect(hours.find((h) => h.hour === 17)!.fwi).toBe(n.late)
      expect(hours.find((h) => h.hour === 26)!.fwi).toBe(n.night)
    }
  })
})

describe('the lesson borrows the page', () => {
  const work = () => {
    get().loadSource({ kind: 'real', id: 'lyt2021' })
    get().beginEdit()
    get().setDay(80, { T: 41 })
    get().select(80)
    get().setMetric('dc')
    useAppStore.setState({ mode: 'lab', lab: { ...get().lab, fuel: 'S2' }, guideOpen: false })
  }
  const mine = () => {
    const { mode, metric, sel, source, lab, days, undo, tab, tryAt } = get()
    return { mode, metric, sel, source, lab, days, undo, tab, tryAt }
  }

  test('leaving gives back the mode, season, edits and lab setup', () => {
    work()
    const before = mine()
    const link = shareHash(get())
    get().startLesson()
    get().openTry()
    LESSON_STEPS.forEach((mode, i) => {
      showStep(i)
      expect(get().mode).toBe(mode)
      expect(get().guideOpen).toBe(false)
      // a link made during the lesson carries the user's own work
      expect(shareHash(get())).toBe(link)
    })
    get().closeLesson()
    get().closeTry()
    expect(mine()).toEqual(before)
  })

  test('another mode or tab ends the lesson, which opens again at the same step', () => {
    for (const away of [() => get().setMode('map'), () => get().openTab('codes')]) {
      useAppStore.setState(start, true)
      get().startLesson()
      get().openTry()
      showStep(2)
      away()
      expect(get().lesson).toBeNull()
      get().startLesson()
      expect(get().lesson?.step).toBe(2)
    }
  })
})
