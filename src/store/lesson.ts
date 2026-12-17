// The 10-minute lesson (#50): which screen each step uses and the days it points at. Loads on
// demand with the lesson. Every number comes from the engine.
import { compareSeason, type CompareDay } from '../engine/compare.ts'
import { dangerClass } from '../engine/index.ts'
import { loadHourly } from '../data/hourly/index.ts'
import { useAppStore } from './app.ts'
import { LAB_START, NO_OVERRIDES } from './lab.ts'
import { START_SOURCE } from './season.ts'
import { SCENE } from './try.ts'

/** The mode each step uses, in order. */
export const LESSON_STEPS = ['season', 'season', 'season', 'lab', 'season'] as const
/** The step about the night, shown with the old vs new FWI view. */
export const NIGHT_STEP = 4

/** First day after the lesson's day with the lowest danger class, to show beside it. */
export const QUIET_DAY = SCENE.codes.findIndex((c, i) => i > SCENE.sel && dangerClass(c.fwi) === 0)

/** 2 am the next morning, in the comparison's hours. */
const NIGHT_HOUR = 26
/** A night counts only after an afternoon at least this high, and with less rain than this (mm). */
const HIGH = 20
const DRY = 0.2

export interface Night {
  day: number
  /** FWI2025 at 5 pm, and at 2 am the next morning */
  late: number
  night: number
}

/** The dry night that calms a fire most, and the one that calms it least. */
export function pickNights(days: readonly (CompareDay | null)[]): { calm: Night; busy: Night } {
  const nights = days.flatMap((d, day): Night[] => {
    const night = d?.hours.find((h) => h.hour === NIGHT_HOUR)?.fwi
    if (!d || d.late === null || d.late < HIGH || night === undefined) return []
    const rain = d.hours.reduce((sum, h) => sum + (h.hour > 13 ? h.rain : 0), 0)
    return rain < DRY ? [{ day, late: d.late, night }] : []
  })
  const first = nights[0]
  if (!first) throw new Error('no dry night after a high afternoon')
  return {
    calm: nights.reduce((a, b) => (b.night / b.late < a.night / a.late ? b : a), first),
    busy: nights.reduce((a, b) => (b.night > a.night ? b : a), first),
  }
}

/** The two nights of the lesson's season. */
export async function loadNights(): Promise<{ calm: Night; busy: Night }> {
  const start = SCENE.codes.findIndex((c) => !c.pre)
  return pickNights(compareSeason(await loadHourly(START_SOURCE.id), SCENE.site, SCENE.year, start))
}

/** Goes to a step and sets its scene. The user's own work must already be set aside (openTry). */
export function showStep(step: number): void {
  const { lesson, tryAt, loadSource } = useAppStore.getState()
  if (!lesson) return
  loadSource(START_SOURCE)
  useAppStore.setState({
    lesson: { ...lesson, step },
    lessonAt: step,
    // set here, not with setMode, which would end the lesson and may open the mode's guide
    mode: LESSON_STEPS[step]!,
    metric: 'fwi',
    tryPick: null,
    tryAt: { ...tryAt, lab: 0 },
    seasonView: step === NIGHT_STEP ? 'compare' : 'floor',
    lab: { ...LAB_START },
    ovr: { ...NO_OVERRIDES },
  })
}
