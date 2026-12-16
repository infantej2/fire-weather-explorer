import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GLOSSARY, GLOSSARY_STRINGS } from '../i18n/glossary.ts'
import { SOURCE_STRINGS } from '../i18n/index.ts'
import { useAppStore } from '../store/app.ts'
import { fold, searchGlossary } from './glossary.ts'
import { Glossary } from './organisms/SourcesExtras.tsx'

/** The entries ported from the legacy app; every entry added since must name its source. */
const LEGACY = 'fwi ffmc dmc dc isi bui ros hfi ftype hotspot firearea dclass cffdrs ha'.split(' ')

const keysOf = (lang: 'en' | 'fr', query: string) => searchGlossary(lang, query).map((e) => e.key)

describe('glossary data', () => {
  it('has the same entries in English and French', () => {
    expect(Object.keys(GLOSSARY.fr)).toEqual(Object.keys(GLOSSARY.en))
    expect(Object.keys(GLOSSARY.en)).toHaveLength(LEGACY.length + 26)
    expect(Object.keys(SOURCE_STRINGS.fr)).toEqual(Object.keys(SOURCE_STRINGS.en))
  })

  it.each(['en', 'fr'] as const)('names a known source for every new entry (%s)', (lang) => {
    for (const [key, [term, meaning, source]] of Object.entries(GLOSSARY[lang])) {
      expect(term, key).not.toBe('')
      expect(meaning, key).not.toBe('')
      if (LEGACY.includes(key)) expect(source, key).toBeUndefined()
      else expect(GLOSSARY_STRINGS[lang].sources[source!]?.[1], key).toMatch(/^https:/)
    }
  })
})

describe('searchGlossary', () => {
  it('ignores case, accents, apostrophe style and hyphens', () => {
    expect(fold('Éteint – D’été')).toBe("eteint – d'ete")
    expect(keysOf('fr', 'LITIERE')).toContain('litter')
    expect(keysOf('fr', 'LITIERE')).toEqual(keysOf('fr', 'litière'))
    expect(keysOf('fr', "condition d'incendie")).toHaveLength(4)
    expect(keysOf('en', 'mop up')).toContain('mopUp')
  })

  it('looks in the term, the meaning and the other language’s term', () => {
    expect(keysOf('en', 'lichen')).toEqual(['ladderFuels'])
    expect(keysOf('en', 'tison')).toEqual(['firebrand'])
    expect(keysOf('en', 'zzz')).toEqual([])
  })

  it('sorts by the current language, accents in their place', () => {
    const terms = (lang: 'en' | 'fr') => searchGlossary(lang).map((e) => e.term)
    expect(terms('en')[0]).toBe('Being held (BH)')
    for (const lang of ['en', 'fr'] as const)
      expect(terms(lang)).toEqual(terms(lang).toSorted(new Intl.Collator(lang).compare))
    expect(keysOf('en', '')).not.toEqual(keysOf('fr', ''))
  })
})

describe('Glossary', () => {
  beforeEach(() => useAppStore.setState({ lang: 'en' }))
  afterEach(cleanup)

  it('filters the list as you type, and says when nothing matches', () => {
    const { container } = render(<Glossary />)
    const terms = () => container.querySelectorAll('dt')
    const box = screen.getByLabelText('Find a word')
    expect(terms()).toHaveLength(40)
    expect(screen.getByRole('status').textContent).toBe('')
    fireEvent.change(box, { target: { value: 'LADDER' } })
    expect([...terms()].map((t) => t.textContent)).toEqual(['Ladder fuels Combustibles étagés'])
    fireEvent.change(box, { target: { value: 'zzz' } })
    expect(terms()).toHaveLength(0)
    expect(screen.getByRole('status').textContent).toMatch(/^No words match/)
    fireEvent.change(box, { target: { value: '' } })
    expect(terms()).toHaveLength(40)
  })

  it('marks the other language and links each new term to its source', () => {
    useAppStore.setState({ lang: 'fr' })
    const { container } = render(<Glossary />)
    fireEvent.change(screen.getByLabelText('Trouver un mot'), { target: { value: 'litiere' } })
    const other = [...container.querySelectorAll('dt span')].find((e) => e.textContent === 'Litter')
    expect(other?.getAttribute('lang')).toBe('en')
    const link = screen.getAllByRole('link', { name: 'Glossaire du CIFFC' })[0]
    expect(link?.getAttribute('href')).toBe('https://glossary.ciffc.ca')
  })
})
