import { describe, expect, it } from 'vitest'
import { pickLang, readHash, writeHash } from './url.ts'

describe('URL hash', () => {
  it('reads mode and language', () => {
    expect(readHash('#mode=lab&lang=fr')).toEqual({ mode: 'lab', lang: 'fr' })
    expect(readHash('#lang=fr')).toEqual({ mode: undefined, lang: 'fr' })
    expect(readHash('#mode=nope&lang=de')).toEqual({ mode: undefined, lang: undefined })
    expect(readHash('')).toEqual({ mode: undefined, lang: undefined })
  })
  it('round-trips', () =>
    expect(readHash(writeHash('danger', 'en'))).toEqual({ mode: 'danger', lang: 'en' }))
  it('picks the language like the legacy app', () => {
    expect(pickLang('fr', 'en', ['en-CA'])).toBe('fr')
    expect(pickLang(undefined, 'fr', ['en-CA'])).toBe('fr')
    expect(pickLang(undefined, 'garbage', ['fr-CA'])).toBe('fr')
    expect(pickLang(undefined, null, ['en-US'])).toBe('en')
    expect(pickLang(undefined, null, [])).toBe('en')
  })
})
