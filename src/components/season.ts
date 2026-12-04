// Display helpers for Season mode that combine strings, data and store state.
import { DANGER_CLASSES, dangerClass } from '../engine/index.ts'
import { NORMALS, REAL_SEASONS } from '../data/index.ts'
import type { SeasonStrings } from '../i18n/index.ts'
import type { Strings } from '../i18n/en.ts'
import type { LiveSeasonEntry, LoadedSource } from '../store/season.ts'

/** prefers-reduced-motion, read once like the legacy app. */
export const reduceMotion: boolean =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Danger class of an FWI value: index, name and the CSS colour of its band. */
export function danger(t: Strings, fwi: number): { i: number; name: string; color: string } {
  const i = Math.max(0, dangerClass(fwi))
  return { i, name: t.dangerClasses[i] ?? '', color: `var(--c${i + 1})` }
}
export const DANGER_COUNT = DANGER_CLASSES.length

/** Place name of a real season: bundled (translated) or live (from the geocoder). */
export function realPlace(
  ss: SeasonStrings,
  id: string,
  live: Readonly<Record<string, LiveSeasonEntry>>,
): { place: string; year: number; note: string | null } {
  const b = REAL_SEASONS[id]
  if (b) {
    const s = (ss.real as Record<string, { place: string; note: string }>)[id]
    return { place: s?.place ?? id, year: b.year, note: s?.note ?? null }
  }
  const l = live[id]
  return { place: l?.place ?? id, year: l?.year ?? 0, note: null }
}

/** The loaded season's display name (legacy `srcName`). */
export function sourceName(
  t: Strings,
  ss: SeasonStrings,
  s: LoadedSource,
  live: Readonly<Record<string, LiveSeasonEntry>>,
): string {
  if (s.kind === 'real') {
    const r = realPlace(ss, s.id, live)
    return t.source.realName(r.place, r.year)
  }
  if (s.kind === 'typical') {
    const place = (ss.normals as Record<string, { place: string }>)[s.id]?.place ?? s.id
    return t.source.typicalName(place, s.seed)
  }
  return ss.made[s.id]
}

/** Station name of a typical-season place. */
export const stationOf = (id: string): string => NORMALS[id]?.station ?? id
