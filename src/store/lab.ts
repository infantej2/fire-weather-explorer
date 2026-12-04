// Fire lab state: the fire setup, weather overrides and the grow animation flag.
// Ported from the legacy `lab` module (legacy/index.html, EN copy lines 4794–4844).
import type { StateCreator } from 'zustand'
import {
  dayOfYear,
  runFbp,
  FUEL_TYPES,
  type DayCodes,
  type DayWeather,
  type FireLabResult,
  type FuelType,
  type Site,
} from '../engine/index.ts'

/** The fire setup sliders (legacy `st`). */
export interface LabSetup {
  fuel: FuelType
  /** Percent conifer, M-1 and M-2 */
  pc: number
  /** Percent grass curing, O-1a and O-1b */
  cur: number
  /** Percent slope */
  ps: number
  /** Wind direction, degrees off uphill (−180 to 180) */
  wd: number
  /** Minutes since ignition */
  et: number
}

/** Day values the user can replace with their own (legacy `ovr`). */
export type LabOverrideKey = 'ws' | 'ffmc' | 'bui'
export type LabOverrides = Record<LabOverrideKey, number | null>

/** The setup the lab opens with, as in the legacy app. */
export const LAB_START: LabSetup = { fuel: 'C2', pc: 50, cur: 80, ps: 15, wd: 0, et: 60 }
export const NO_OVERRIDES: LabOverrides = { ws: null, ffmc: null, bui: null }

/** Elapsed time used to size the plot, minutes: the plot fits the fire at its largest. */
export const LAB_MAX_ET = 120
/** Elapsed time the Compare fuels list uses, minutes. */
export const COMPARE_ET = 60

export interface LabSlice {
  lab: LabSetup
  ovr: LabOverrides
  /** The Watch it grow animation is running */
  growing: boolean

  setLab: (patch: Partial<LabSetup>) => void
  setOverride: (k: LabOverrideKey, v: number) => void
  /** Puts back the selected day's wind, FFMC and BUI (legacy useDay and lab.reset). */
  clearOverrides: () => void
  setGrowing: (g: boolean) => void
}

export const createLabSlice: StateCreator<LabSlice, [], [], LabSlice> = (set, get) => ({
  lab: { ...LAB_START },
  ovr: { ...NO_OVERRIDES },
  growing: false,
  setLab: (patch) => set({ lab: { ...get().lab, ...patch } }),
  setOverride: (k, v) => set({ ovr: { ...get().ovr, [k]: v } }),
  clearOverrides: () => set({ ovr: { ...NO_OVERRIDES } }),
  setGrowing: (growing) => set({ growing }),
})

/** What the lab reads from the rest of the store. */
export interface LabHost {
  lab: LabSetup
  ovr: LabOverrides
  sel: number
  year: number
  site: Site
  days: readonly DayWeather[]
  codes: readonly DayCodes[]
}

/** The selected day's wind, FFMC and BUI (legacy `dayv`). */
export function dayValues(s: LabHost): Record<LabOverrideKey, number> {
  return {
    ffmc: s.codes[s.sel]?.ffmc ?? 0,
    bui: s.codes[s.sel]?.bui ?? 0,
    ws: s.days[s.sel]?.W ?? 0,
  }
}

/** The value the lab uses: the user's own, or the selected day's (legacy `eff`). */
export function effective(s: LabHost, k: LabOverrideKey): number {
  return s.ovr[k] ?? dayValues(s)[k]
}

/** True when any of wind, FFMC or BUI is the user's own (legacy `lab.custom`). */
export const isLabCustom = (s: Pick<LabHost, 'ovr'>): boolean =>
  s.ovr.ws !== null || s.ovr.ffmc !== null || s.ovr.bui !== null

/** FBP for a fuel and elapsed time with the lab's weather; `flat` ignores the slope (legacy `run`). */
export function runLab(s: LabHost, fuel: FuelType, et: number, flat: boolean): FireLabResult {
  return runFbp({
    fuel,
    ffmc: effective(s, 'ffmc'),
    bui: effective(s, 'bui'),
    ws: effective(s, 'ws'),
    windDir: s.lab.wd,
    slope: flat ? 0 : s.lab.ps,
    site: s.site,
    jd: dayOfYear(s.year, s.sel),
    pc: s.lab.pc,
    cur: s.lab.cur,
    et,
  })
}

/**
 * Half the plot's width in metres (legacy `E`): large enough for the fire after two hours,
 * at least 150 m.
 */
export function plotScale(far: Pick<FireLabResult, 'dh' | 'df' | 'db'>): number {
  return Math.max(150, far.dh / 1.5, far.df / 0.8, far.db / 0.3)
}

/** The fire now and the plot scale (legacy `update`). */
export function labFire(s: LabHost): { res: FireLabResult; E: number } {
  const res = runLab(s, s.lab.fuel, s.lab.et, false)
  return { res, E: plotScale(runLab(s, s.lab.fuel, LAB_MAX_ET, false)) }
}

/** Area of the fire ellipse, hectares. */
export const fireArea = (r: Pick<FireLabResult, 'dh' | 'db' | 'df'>): number =>
  (((Math.PI * (r.dh + r.db)) / 2) * r.df) / 1e4

export interface FuelRow {
  fuel: FuelType
  ros: number
  ft: FireLabResult['ft']
}

/** Every fuel on flat ground after an hour with the lab's weather (legacy `fuelList`). */
export function compareFuels(s: LabHost): FuelRow[] {
  return FUEL_TYPES.map((fuel) => {
    const o = runLab(s, fuel, COMPARE_ET, true)
    return { fuel, ros: o.ros, ft: o.ft }
  })
}
