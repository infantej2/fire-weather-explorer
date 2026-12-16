// Strings of the Try it tab. Not in index.ts, so they stay out of the first load.
import { useAppStore } from '../store/app.ts'
import { tryEn, type TryStrings } from './try.en.ts'
import { tryFr } from './try.fr.ts'

export const TRY_STRINGS: Record<'en' | 'fr', TryStrings> = { en: tryEn, fr: tryFr }

export function useTryStrings(): TryStrings {
  return TRY_STRINGS[useAppStore((s) => s.lang)]
}
