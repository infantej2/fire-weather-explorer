// Fire map's strings load with the map, so they stay out of the first-load bundle.
// Import this module only from code that loads on demand with the map.
import { useAppStore } from '../store/app.ts'
import type { Widen } from './en.ts'
import type { Lang } from './index.ts'
import { mapEn } from './map.en.ts'
import { mapFr } from './map.fr.ts'
import sourcesEn from './map-sources.en.json'
import sourcesFr from './map-sources.fr.json'

/** The shape both languages match: same keys, same function signatures. */
export type MapStrings = Widen<typeof mapEn>
export const MAP_STRINGS: Record<Lang, MapStrings> = { en: mapEn, fr: mapFr }

/** Fire map's Sources tab and the Map tab's data credit, with markup (project text only). */
export type MapSourceStrings = typeof sourcesEn
export const MAP_SOURCES: Record<Lang, MapSourceStrings> = { en: sourcesEn, fr: sourcesFr }

export function useMapT(): MapStrings {
  return MAP_STRINGS[useAppStore((s) => s.lang)]
}

export function useMapSources(): MapSourceStrings {
  return MAP_SOURCES[useAppStore((s) => s.lang)]
}
