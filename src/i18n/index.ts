import { seasonDate } from '../engine/index.ts'
import { useAppStore } from '../store/app.ts'
import { en, type Strings } from './en.ts'
import { fr } from './fr.ts'
import seasonsEn from './seasons.en.json'
import seasonsFr from './seasons.fr.json'
import sourcesEn from './sources.en.json'
import sourcesFr from './sources.fr.json'

export type Lang = 'en' | 'fr'
export const STRINGS: Record<Lang, Strings> = { en, fr }

/** Names and notes of the bundled seasons. */
export type SeasonStrings = typeof seasonsEn
export const SEASON_STRINGS: Record<Lang, SeasonStrings> = { en: seasonsEn, fr: seasonsFr }

/**
 * Longer text that carries markup (links, bold): Sources tabs, glossary, credits.
 * Written by the project, never by users, so components may render it as HTML.
 */
export type SourceStrings = typeof sourcesEn
export const SOURCE_STRINGS: Record<Lang, SourceStrings> = { en: sourcesEn, fr: sourcesFr }

/** A glossary entry: the term, its meaning and, for terms taken from a published glossary, the source. */
export type GlossEntry = [
  term: string,
  meaning: string,
  source?: keyof SourceStrings['glossSources'],
]
/** Both glossaries. JSON arrays have no fixed length for TypeScript; glossary.test.tsx checks their shape. */
export const GLOSSARY = {
  en: sourcesEn.gloss,
  fr: sourcesFr.gloss,
} as unknown as Record<Lang, Record<string, GlossEntry>>

/** Strings for the current language. */
export function useT(): Strings {
  return STRINGS[useAppStore((s) => s.lang)]
}

export function useSeasonStrings(): SeasonStrings {
  return SEASON_STRINGS[useAppStore((s) => s.lang)]
}

export function useSources(): SourceStrings {
  return SOURCE_STRINGS[useAppStore((s) => s.lang)]
}

/** "May 31" / "31 mai" for season day `i` of `year` (legacy `label`). */
export function dayLabel(t: Strings, year: number, i: number): string {
  const d = seasonDate(year, i)
  return t.day.date(t.day.months[d.getUTCMonth()] ?? '', d.getUTCDate())
}
