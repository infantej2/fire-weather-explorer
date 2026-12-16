// Season state: the loaded weather, its codes, edits, undo and brushes.
// Ported from the legacy app's season state (legacy/index.html, EN copy lines 4108–4404).
import type { StateCreator } from 'zustand'
import {
  SEASON_DAYS,
  applyBrush,
  computeSeason,
  seasonFromSource,
  type BrushKey,
  type DayCodes,
  type DayWeather,
  type SeasonSource,
  type Site,
} from '../engine/index.ts'
import type { HourlyColumns } from '../engine/compare.ts'
import { REAL_SEASONS, SEASON_DATA, type LiveSeason, type RealSeasonData } from '../data/index.ts'

/** Undo keeps this many steps, as in the legacy app. */
export const UNDO_LIMIT = 60
/** Day selected when a live season loads (legacy FOCUS for live seasons). */
export const LIVE_FOCUS_DAY = 90
/** Day selected for invented seasons: the June heat wave starts on its day, the others mid-season. */
export const MADE_FOCUS_DAY = { heat: 70, other: 90 } as const
/** A day counts as edited when its FWI moved by more than this. */
export const EDIT_EPS = 0.05

/** The season the app opens with, as the legacy start-up does. */
export const START_SOURCE: SeasonSource = { kind: 'real', id: 'on2026' }

/** A season loaded live from Open-Meteo during this visit. */
export interface LiveSeasonEntry {
  /** Place name with its province or state, from the geocoder */
  place: string
  year: number
  lat: number
  lon: number
  elev: number
  T: number[]
  H: number[]
  W: number[]
  R: number[]
  /** The hourly weather behind it, or undefined when hours are missing */
  hourly?: HourlyColumns
}

/** What Season's stage shows: the forest floor, or the older FWI beside FWI2025 (#48). */
export type SeasonView = 'floor' | 'compare'

export type LoadedSource = SeasonSource & { edited: boolean }

export interface SeasonSlice {
  source: LoadedSource
  days: DayWeather[]
  codes: DayCodes[]
  /** First day codes are computed (SEASON_DAYS if they never start) */
  startDay: number
  year: number
  site: Site
  /** The season as loaded, before any edit */
  orig: { days: DayWeather[]; codes: DayCodes[] }
  undo: DayWeather[][]
  /** Codes before the last change (the dashed line), or null */
  ghost: DayCodes[] | null
  brush: BrushKey | null
  /** performance.now() when the season loaded; the chart line draws in for a second after */
  loadedAt: number
  /** Seasons loaded live this visit, in load order */
  live: Record<string, LiveSeasonEntry>
  seasonView: SeasonView
  /** FWI2025 in the late afternoon of each day, for the timeline, while the comparison shows it */
  compareLine: (number | null)[] | null

  setSeasonView: (v: SeasonView) => void
  setCompareLine: (line: (number | null)[] | null) => void
  loadSource: (s: SeasonSource) => void
  /** Starts an edit: marks the season edited, saves an undo step and the before line. */
  beginEdit: () => void
  /** Changes some of one day's weather and recomputes. Call beginEdit first. */
  setDay: (i: number, patch: Partial<DayWeather>) => void
  /** Applies the current brush to day `i`, selects it and recomputes. */
  paint: (i: number) => void
  undoEdit: () => void
  clearGhost: () => void
  resetEdits: () => void
  setBrush: (b: BrushKey | null) => void
  /** Adds a live season to the list and loads it. */
  addLive: (id: string, entry: LiveSeasonEntry) => void
}

/** The store's entry for a season loaded from Open-Meteo. */
export function liveEntry(place: string, s: LiveSeason): LiveSeasonEntry {
  return {
    place,
    year: s.year,
    ...s.site,
    T: s.days.map((d) => d.T),
    H: s.days.map((d) => d.H),
    W: s.days.map((d) => d.W),
    R: s.days.map((d) => d.R),
    hourly: s.hourly,
  }
}

/** What the season slice needs from the rest of the store. */
interface Host {
  sel: number
  playing: boolean
}

const copyDays = (ds: readonly DayWeather[]): DayWeather[] => ds.map((d) => ({ ...d }))

/** Real seasons: the bundled ones plus any loaded live. */
export function realSeasons(
  live: Readonly<Record<string, LiveSeasonEntry>>,
): Readonly<Record<string, RealSeasonData | LiveSeasonEntry>> {
  return { ...REAL_SEASONS, ...live }
}

/** Builds the day list, year and site for a source (legacy `seasonFor`). */
export function buildSeason(s: SeasonSource, live: Readonly<Record<string, LiveSeasonEntry>>) {
  return seasonFromSource(s, { ...SEASON_DATA, real: realSeasons(live) })
}

/** The day selected when a source loads (legacy `loadSource`): its focus day, but never before codes start. */
export function focusDay(s: SeasonSource, startDay: number): number {
  const want =
    s.kind === 'real'
      ? (REAL_SEASONS[s.id]?.focusDay ?? LIVE_FOCUS_DAY)
      : s.kind === 'made' && s.id === 'heat'
        ? MADE_FOCUS_DAY.heat
        : MADE_FOCUS_DAY.other
  return Math.max(want, Math.min(startDay, SEASON_DAYS - 1))
}

/** True when day `i` no longer matches the loaded data (legacy `dayEdited`). */
export function isDayEdited(s: Pick<SeasonSlice, 'days' | 'codes' | 'orig'>, i: number): boolean {
  const a = s.days[i]
  const b = s.orig.days[i]
  const c = s.codes[i]
  const o = s.orig.codes[i]
  if (!a || !b || !c || !o) return false
  return (
    a.T !== b.T ||
    a.H !== b.H ||
    a.W !== b.W ||
    a.R !== b.R ||
    (!c.pre && Math.abs(c.fwi - o.fwi) > EDIT_EPS)
  )
}

const now = () => (typeof performance === 'undefined' ? 0 : performance.now())

/** Fresh state for a source. */
function loaded(s: SeasonSource, live: Readonly<Record<string, LiveSeasonEntry>>) {
  const { days, year, site } = buildSeason(s, live)
  const { codes, startDay } = computeSeason(days, { lat: site.lat, year })
  return {
    source: { ...s, edited: false } as LoadedSource,
    days,
    codes,
    startDay,
    year,
    site,
    orig: { days: copyDays(days), codes },
    undo: [],
    ghost: null,
    brush: null,
    loadedAt: now(),
    compareLine: null,
    sel: focusDay(s, startDay),
    playing: false,
  }
}

export const createSeasonSlice: StateCreator<SeasonSlice & Host, [], [], SeasonSlice & Host> = (
  set,
  get,
) => {
  const recompute = (days: DayWeather[]) => {
    const { site, year } = get()
    const { codes, startDay } = computeSeason(days, { lat: site.lat, year })
    return { days, codes, startDay }
  }
  return {
    ...loaded(START_SOURCE, {}),
    live: {},
    seasonView: 'floor',
    compareLine: null,

    setSeasonView: (seasonView) => set({ seasonView }),
    setCompareLine: (compareLine) => set({ compareLine }),
    loadSource: (s) => set(loaded(s, get().live)),
    beginEdit: () => {
      const { source, undo, days, codes } = get()
      const next = [...undo, copyDays(days)]
      if (next.length > UNDO_LIMIT) next.shift()
      set({
        source: source.edited ? source : { ...source, edited: true },
        undo: next,
        ghost: codes.slice(),
      })
    },
    setDay: (i, patch) => {
      const old = get().days[i]
      if (!old) return
      const days = get().days.slice()
      days[i] = { ...old, ...patch }
      set(recompute(days))
    },
    paint: (i) => {
      const { brush, days } = get()
      const old = days[i]
      if (!brush || !old) return
      const next = days.slice()
      next[i] = applyBrush(old, brush)
      set({ ...recompute(next), sel: i })
    },
    undoEdit: () => {
      const undo = get().undo.slice()
      const days = undo.pop()
      if (!days) return
      set({ ghost: get().codes.slice(), undo, ...recompute(days) })
    },
    clearGhost: () => set({ ghost: null }),
    resetEdits: () => {
      const { source, orig } = get()
      if (!source.edited) return
      set({
        source: { ...source, edited: false },
        undo: [],
        ghost: null,
        ...recompute(copyDays(orig.days)),
      })
    },
    setBrush: (brush) => set({ brush }),
    addLive: (id, entry) => {
      const live = { ...get().live, [id]: entry }
      set({ live, ...loaded({ kind: 'real', id }, live) })
    },
  }
}
