// What drives what's strings load with the mode, so they stay out of the first-load bundle.
// Import this module only from code that loads on demand with the mode.
import { useAppStore } from '../store/app.ts'
import type { Widen } from './en.ts'
import { exploreEn } from './explore.en.ts'
import { exploreFr } from './explore.fr.ts'
import sourcesEn from './explore-sources.en.json'
import sourcesFr from './explore-sources.fr.json'
import type { Lang } from './index.ts'

/** The shape both languages match: same keys, same function signatures. */
export type ExploreStrings = Widen<typeof exploreEn>
export const EXPLORE_STRINGS: Record<Lang, ExploreStrings> = { en: exploreEn, fr: exploreFr }

/** What drives what's Sources tab, with markup (project text only). */
export type ExploreSourceStrings = typeof sourcesEn
export const EXPLORE_SOURCES: Record<Lang, ExploreSourceStrings> = { en: sourcesEn, fr: sourcesFr }

export function useExploreT(): ExploreStrings {
  return EXPLORE_STRINGS[useAppStore((s) => s.lang)]
}

export function useExploreSources(): ExploreSourceStrings {
  return EXPLORE_SOURCES[useAppStore((s) => s.lang)]
}
