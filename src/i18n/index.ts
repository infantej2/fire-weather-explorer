import { useAppStore } from '../store/app.ts'
import { en, type Strings } from './en.ts'
import { fr } from './fr.ts'

export type Lang = 'en' | 'fr'
export const STRINGS: Record<Lang, Strings> = { en, fr }

/** Strings for the current language. */
export function useT(): Strings {
  return STRINGS[useAppStore((s) => s.lang)]
}
