// The full glossary (#49). Loads on demand with the Sources tabs, so it stays out of the first load.
import { useAppStore } from '../store/app.ts'
import en from './glossary.en.json'
import fr from './glossary.fr.json'
import { TIP_TERMS, type Lang } from './index.ts'

export type GlossaryStrings = typeof en
export const GLOSSARY_STRINGS: Record<Lang, GlossaryStrings> = { en, fr }

/** A glossary entry: the term, its meaning and, for terms taken from a published glossary, the source. */
export type GlossEntry = [term: string, meaning: string, source?: keyof GlossaryStrings['sources']]

/** Both glossaries. JSON arrays have no fixed length for TypeScript; glossary.test.tsx checks their shape. */
export const GLOSSARY: Record<Lang, Record<string, GlossEntry>> = {
  en: { ...TIP_TERMS.en, ...(en.terms as unknown as Record<string, GlossEntry>) },
  fr: { ...TIP_TERMS.fr, ...(fr.terms as unknown as Record<string, GlossEntry>) },
}

export function useGlossaryStrings(): GlossaryStrings {
  return GLOSSARY_STRINGS[useAppStore((s) => s.lang)]
}
