// Fire map helpers for the UI: the map data and renderer, loaded the first time a map mode or the
// Map tab needs them, and the date and number formats the map's text uses.
import { useEffect, useState } from 'react'
import { mapDate } from '../data/map-calendar.ts'
import type { DangerStats, FireAreas, FireMapData } from '../data/map/index.ts'
import type { Strings } from '../i18n/en.ts'
import type { MapStrings } from '../i18n/map.ts'
import type { MapRenderer } from '../renderers/map.ts'

let loading: Promise<FireMapData> | null = null
let loaded: FireMapData | null = null

/** Loads the map data once (base map, reported fires, hotspots) and builds the fire areas. */
export function loadMapData(): Promise<FireMapData> {
  loading ??= import('../data/map/index.ts').then((m) => m.loadFireMap()).then((d) => (loaded = d))
  return loading
}

/** The map data once it is loaded (null until then); starts the load. */
export function useMapData(): FireMapData | null {
  const [data, setData] = useState(loaded)
  useEffect(() => {
    if (data) return
    let gone = false
    loadMapData().then(
      (d) => {
        if (!gone) setData(d)
      },
      () => {},
    )
    return () => {
      gone = true
    }
  }, [data])
  return data
}

let dangerLoading: Promise<DangerStats> | null = null
let dangerLoaded: DangerStats | null = null

/** Loads the daily FWI grid once and counts the danger classes (legacy `dgStats`). */
export function loadMapDanger(areas: FireAreas): Promise<DangerStats> {
  dangerLoading ??= import('../data/map/index.ts')
    .then((m) => m.loadMapDanger(areas))
    .then((d) => (dangerLoaded = d.stats))
  return dangerLoading
}

/** The danger statistics once the FWI grid is loaded (null until then); starts the load once the fire areas are in. */
export function useMapDanger(areas: FireAreas | null): DangerStats | null {
  const [stats, setStats] = useState(dangerLoaded)
  useEffect(() => {
    if (stats || !areas) return
    let gone = false
    loadMapDanger(areas).then(
      (d) => {
        if (!gone) setStats(d)
      },
      () => {},
    )
    return () => {
      gone = true
    }
  }, [stats, areas])
  return stats
}

/** The map view's renderer while it is mounted, for the Map tab's list and the card's buttons. */
export const mapView: { renderer: MapRenderer | null } = { renderer: null }

/** "Jul 12" / "12 juill." for map day `d` (0 = April 1, 2026). */
export function mapDayLabel(t: Strings, d: number): string {
  const { month, day } = mapDate(d)
  return t.day.date(t.day.months[month]!, day)
}

/** Province or agency name of a reported fire. */
export const agencyName = (m: MapStrings, ag: string): string => m.provinces[ag] ?? ag
