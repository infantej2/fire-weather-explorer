import { GLOSSARY, type GlossEntry } from '../i18n/glossary.ts'
import type { Lang } from '../i18n/index.ts'

export interface GlossItem {
  key: string
  term: string
  meaning: string
  source: GlossEntry[2]
  /** The same term in the other language. */
  other: string
}

/** Text as the search compares it: no case or accents, one kind of apostrophe, hyphens as spaces. */
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[\s-]+/g, ' ')
    .trim()

/** The glossary in `lang`, A to Z, keeping the entries whose term (either language) or meaning has `query`. */
export function searchGlossary(lang: Lang, query = ''): GlossItem[] {
  const others = GLOSSARY[lang === 'en' ? 'fr' : 'en']
  const q = fold(query)
  return Object.entries(GLOSSARY[lang])
    .map(([key, [term, meaning, source]]) => ({
      key,
      term,
      meaning,
      source,
      other: others[key]?.[0] ?? '',
    }))
    .filter((e) => [e.term, e.other, e.meaning].some((text) => fold(text).includes(q)))
    .sort((a, b) => a.term.localeCompare(b.term, lang))
}
