// Strings of the old vs new FWI view. Not in index.ts, so they stay out of the first load.
import { useAppStore } from '../store/app.ts'
import { compareEn, type CompareStrings } from './compare.en.ts'
import { compareFr } from './compare.fr.ts'

export const COMPARE_STRINGS: Record<'en' | 'fr', CompareStrings> = { en: compareEn, fr: compareFr }

export function useCompareStrings(): CompareStrings {
  return COMPARE_STRINGS[useAppStore((s) => s.lang)]
}
