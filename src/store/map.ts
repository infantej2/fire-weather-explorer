// Fire map state, shared by Fire map and Danger vs fires: the map's own day, playback and the options.
// Ported from the legacy `fmap` module's playback state (legacy/index.html, EN copy lines 5341–5344, 5693–5706).
import type { StateCreator } from 'zustand'
import { MAP_DAYS } from '../data/map-calendar.ts'
import type { MapAreaPick } from '../renderers/map.ts'

export interface MapOptions {
  /** Pulse when a fire grows */
  pulse: boolean
  /** Burning blocks jostle */
  bob: boolean
  /** Flames, embers and smoke */
  flames: boolean
  /** Danger vs fires: fires drawn on top of the danger map */
  fires: boolean
  /** Danger vs fires: faded danger colours, bigger hotspots */
  spot: boolean
}

/** Playback speeds, days per second; the Speed button steps through them. */
export const MAP_SPEEDS = [1, 2, 4, 8] as const
export type MapSpeed = (typeof MAP_SPEEDS)[number]

/** The map opens on Jul 12, 2026, as the legacy map did. */
export const MAP_START_DAY = 102

/** The card on the map: a reported fire from the list, or a fire area picked on the map. */
export type MapCard = { kind: 'fire'; id: number } | { kind: 'area'; pick: MapAreaPick }

export interface MapSlice {
  /** The map's day: fractional while playing, 0 = April 1, 2026 */
  mapDay: number
  mapPlaying: boolean
  mapSpeed: MapSpeed
  mapOpt: MapOptions
  mapCard: MapCard | null
  setMapCard: (c: MapCard | null) => void
  setMapDay: (d: number) => void
  /** Steps a whole day back or forward and stops playback (legacy ◀ ▶) */
  stepMapDay: (d: -1 | 1) => void
  /** Play from the start again once at the last day (legacy mapPlay) */
  toggleMapPlay: () => void
  setMapPlaying: (on: boolean) => void
  cycleMapSpeed: () => void
  setMapOpt: (k: keyof MapOptions, on: boolean) => void
  /** Spotlight on or off; turning it on also puts the fires back on top (legacy setSpot) */
  setMapSpot: (on: boolean) => void
}

const reduce =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const clampMapDay = (d: number) => Math.max(0, Math.min(MAP_DAYS - 1, d))

export const createMapSlice: StateCreator<MapSlice, [], [], MapSlice> = (set, get) => ({
  mapDay: MAP_START_DAY,
  mapPlaying: false,
  mapSpeed: 2,
  mapOpt: { pulse: !reduce, bob: !reduce, flames: !reduce, fires: true, spot: false },
  mapCard: null,
  setMapCard: (mapCard) => set({ mapCard }),
  setMapDay: (d) => set({ mapDay: clampMapDay(d) }),
  stepMapDay: (d) => set({ mapPlaying: false, mapDay: clampMapDay(Math.floor(get().mapDay) + d) }),
  toggleMapPlay: () => {
    const { mapPlaying, mapDay } = get()
    if (!mapPlaying && mapDay >= MAP_DAYS - 1) set({ mapDay: 0, mapPlaying: true })
    else set({ mapPlaying: !mapPlaying })
  },
  setMapPlaying: (mapPlaying) => set({ mapPlaying }),
  cycleMapSpeed: () => {
    const i = MAP_SPEEDS.indexOf(get().mapSpeed)
    set({ mapSpeed: MAP_SPEEDS[(i + 1) % MAP_SPEEDS.length]! })
  },
  setMapOpt: (k, on) => set({ mapOpt: { ...get().mapOpt, [k]: on } }),
  setMapSpot: (on) => {
    const o = get().mapOpt
    set({ mapOpt: { ...o, spot: on, fires: on || o.fires } })
  },
})
