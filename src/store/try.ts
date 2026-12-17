// "What would happen?" exercises (#44): a fixed scene, a guess, then the engine's answer.
// No answer is typed in: each question says how to read the answer from the engine's result.
import type { StateCreator } from 'zustand'
import {
  computeSeason,
  dangerClass,
  type DayCodes,
  type DayWeather,
  type FireLabResult,
} from '../engine/index.ts'
import {
  fireArea,
  labFire,
  LAB_START,
  NO_OVERRIDES,
  runLab,
  type LabHost,
  type LabSlice,
} from './lab.ts'
import { buildSeason, focusDay, START_SOURCE, type SeasonSlice } from './season.ts'

export type TryMode = 'season' | 'lab'

/** What a question shows once it is answered. */
export interface TryResult {
  before: number
  after: number
  /** Index of the option that matches the engine's result */
  right: number
  /** Extra number some explanations use: crown share burned (0 to 1), danger class or days */
  extra: number
}

/** The scene every exercise uses: the season the app opens with, on its focus day. */
export const SCENE = (() => {
  const { days, year, site } = buildSeason(START_SOURCE, {})
  const { codes, startDay } = computeSeason(days, { lat: site.lat, year })
  return { days, codes, year, site, sel: focusDay(START_SOURCE, startDay) }
})()

/** Index of the target closest to `v`, compared as ratios (2 is as far from 1 as 0.5 is). */
export function nearest(v: number, targets: readonly number[]): number {
  let best = 0
  targets.forEach((t, i) => {
    if (Math.abs(Math.log(v / t)) < Math.abs(Math.log(v / targets[best]!))) best = i
  })
  return best
}

// ---- Fire lab
type LabChange = Partial<Pick<LabHost, 'lab' | 'ovr'>>
const labHost: LabHost = { ...SCENE, lab: LAB_START, ovr: NO_OVERRIDES }
const wind = SCENE.days[SCENE.sel]!.W

function labTry(
  change: LabChange,
  read: (r: FireLabResult) => number,
  targets: readonly number[],
): { change: LabChange; result: () => TryResult } {
  const run = (c: LabChange) => {
    const h = { ...labHost, ...c }
    return runLab(h, h.lab.fuel, h.lab.et, false)
  }
  return {
    change,
    result: () => {
      const a = run({})
      const before = read(a)
      const after = read(run(change))
      return { before, after, right: nearest(after / before, targets), extra: a.cfb }
    },
  }
}

export const LAB_TRIES = {
  aspen: labTry({ lab: { ...LAB_START, fuel: 'D1' } }, (r) => r.ros, [1, 0.5, 0.17]),
  wind: labTry({ ovr: { ...NO_OVERRIDES, ws: wind * 2 } }, (r) => r.ros, [1, 2, 5]),
  downhill: labTry({ lab: { ...LAB_START, wd: 180 } }, (r) => r.ros, [2, 0.5, 0.05]),
  time: labTry({ lab: { ...LAB_START, et: 120 } }, fireArea, [2, 5, 20]),
  grass: labTry({ lab: { ...LAB_START, fuel: 'O1b' } }, (r) => r.hfi, [2, 1, 0.1]),
} as const

/**
 * Plot scale for the open Fire lab question: wide enough for the fire before and after the change.
 * The lab normally refits the plot to each fire, which would draw a slow fire as large as a fast one.
 */
export function tryScale(k: LabTry): number {
  return Math.max(labFire(labHost).E, labFire({ ...labHost, ...LAB_TRIES[k].change }).E)
}

// ---- Season
/** Codes of the scene's season with one change to the weather on its focus day. */
function codesWith(patch: Partial<DayWeather>): DayCodes[] {
  const days = SCENE.days.slice()
  days[SCENE.sel] = { ...days[SCENE.sel]!, ...patch }
  return computeSeason(days, { lat: SCENE.site.lat, year: SCENE.year }).codes
}
const sceneDay = SCENE.codes[SCENE.sel]!

export const SEASON_TRIES: Record<
  'rain' | 'deep' | 'drizzle' | 'gust' | 'recover',
  { change: Partial<DayWeather>; result: () => TryResult }
> = {
  rain: {
    change: { R: 10 },
    result: () => {
      const after = codesWith({ R: 10 })[SCENE.sel]!.fwi
      const cls = dangerClass(after)
      const right = cls >= 3 ? 0 : cls === 2 ? 1 : 2
      return { before: sceneDay.fwi, after, right, extra: dangerClass(sceneDay.fwi) }
    },
  },
  deep: {
    change: { R: 10 },
    result: () => {
      const after = codesWith({ R: 10 })[SCENE.sel]!.dc
      return {
        before: sceneDay.dc,
        after,
        right: nearest(after / sceneDay.dc, [0.05, 0.5, 0.9]),
        extra: 0,
      }
    },
  },
  drizzle: {
    change: { R: 1 },
    result: () => {
      const dry = codesWith({ R: 0 })[SCENE.sel]!
      const wet = codesWith({ R: 1 })[SCENE.sel]!
      // litter, then duff, then the deep layer: each ignores more rain than the one above
      const layers = (['ffmc', 'dmc', 'dc'] as const).filter((k) => wet[k] < dry[k]).length
      return { before: dry.ffmc, after: wet.ffmc, right: layers - 1, extra: layers }
    },
  },
  gust: {
    change: { W: wind * 2 },
    result: () => {
      const after = codesWith({ W: wind * 2 })[SCENE.sel]!.fwi
      return {
        before: sceneDay.fwi,
        after,
        right: nearest(after / sceneDay.fwi, [1, 1.5, 3]),
        extra: 0,
      }
    },
  },
  recover: {
    change: { R: 25 },
    result: () => {
      const codes = codesWith({ R: 25 })
      const before = SCENE.codes[SCENE.sel - 1]!.dc
      const back = codes.findIndex((c, i) => i > SCENE.sel && c.dc >= before)
      const days = back < 0 ? Infinity : back - SCENE.sel
      return {
        before,
        after: codes[SCENE.sel]!.dc,
        right: days > 30 ? 2 : nearest(days, [7, 14]),
        extra: days,
      }
    },
  },
}

export type LabTry = keyof typeof LAB_TRIES
export type SeasonTry = keyof typeof SEASON_TRIES
export const TRY_ORDER: { lab: readonly LabTry[]; season: readonly SeasonTry[] } = {
  lab: ['aspen', 'wind', 'downhill', 'time', 'grass'],
  season: ['rain', 'deep', 'drizzle', 'gust', 'recover'],
}

// ---- state
/** What an exercise replaces, and puts back when it closes. */
const KEPT = [
  'source',
  'days',
  'codes',
  'startDay',
  'year',
  'site',
  'orig',
  'undo',
  'ghost',
  'brush',
  'loadedAt',
  'sel',
  'seasonView',
  'lab',
  'ovr',
] as const
type Host = SeasonSlice & LabSlice & { sel: number; playing: boolean }
type Saved = Pick<Host, (typeof KEPT)[number]>

export interface TrySlice {
  /** The open question per mode, 0-based; kept while the page is open */
  tryAt: Record<TryMode, number>
  /** The option picked for the open question */
  tryPick: number | null
  /** The user's own season and lab setup while an exercise is open */
  trySaved: Saved | null

  /** Opens the exercise: keeps the user's work aside and sets the scene. */
  openTry: () => void
  /** Records a guess and shows the engine's answer in the picture. */
  pickTry: (mode: TryMode, option: number) => void
  /** Goes to the next question, or back to the first after the last. */
  nextTry: (mode: TryMode) => void
  /** Closes the exercise and puts the user's work back. */
  closeTry: () => void
}

export const createTrySlice: StateCreator<TrySlice & Host, [], [], TrySlice> = (set, get) => {
  const scene = () => {
    get().loadSource(START_SOURCE)
    set({ seasonView: 'floor', lab: { ...LAB_START }, ovr: { ...NO_OVERRIDES } })
  }
  return {
    tryAt: { season: 0, lab: 0 },
    tryPick: null,
    trySaved: null,

    openTry: () => {
      if (get().trySaved) return
      const s = get()
      const saved = Object.fromEntries(KEPT.map((k) => [k, s[k]])) as unknown as Saved
      set({ trySaved: saved, tryPick: null })
      scene()
    },
    pickTry: (mode, option) => {
      if (get().tryPick !== null) return
      // the picture may have been moved to another day or setup since the question opened
      scene()
      if (mode === 'lab') set(LAB_TRIES[TRY_ORDER.lab[get().tryAt.lab]!].change)
      else {
        // the dashed line shows the season before the change; the season isn't marked as the user's edit
        set({ ghost: get().codes.slice() })
        get().setDay(get().sel, SEASON_TRIES[TRY_ORDER.season[get().tryAt.season]!].change)
      }
      set({ tryPick: option })
    },
    nextTry: (mode) => {
      const { tryAt } = get()
      set({
        tryPick: null,
        tryAt: { ...tryAt, [mode]: (tryAt[mode] + 1) % TRY_ORDER[mode].length },
      })
      scene()
    },
    closeTry: () => {
      const saved = get().trySaved
      if (saved) set({ ...saved, playing: false, trySaved: null, tryPick: null })
    },
  }
}
