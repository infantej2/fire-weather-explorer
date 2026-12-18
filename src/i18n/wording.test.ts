// #65: web filters on work networks sort pages by their words, so the text stays plain.
// Why these words: docs/decisions/wording.md
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const AVOID =
  /\b(games?|gam(?:ing|er|ers)|gamif\w*|(?:re)?play(?:s|ed|er|ers|ing|back|ground)?|quiz(?:zes)?|guess(?:es|ed|ing)?|scor(?:es?|ed|ing)|win(?:s|ner|ners|ning)?|toys?|fun|challenges?|jeux?|(?:re)?jou(?:er|ez|e|ent|eur|eurs)|gagn(?:er|ez|é|ant)|devin(?:er|ez|ette))(?![\p{L}\w])/giu

/** The project's name and address, and "jeu de données", French for dataset. */
const ALLOWED = /Fire Weather Playground|fire-weather-playground|jeux? de données/g

/** Source text without comments and property names, which nobody sees on the page. */
const shown = (source: string) =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/brand: \{ lead: 'Fire Weather ', accent: 'Playground' \}/, '')
    .replace(/(^|[{,]\s*)"?\w+"?:/gm, '$1')

const found = (source: string) => shown(source).replace(ALLOWED, '').match(AVOID) ?? []

describe('wording', () => {
  const dir = 'src/i18n/'
  const files = readdirSync(dir).filter((f) => /\.(ts|json)$/.test(f) && !f.includes('.test.'))

  it.each(files)('%s has none of the avoided words', (f) => {
    expect(found(readFileSync(dir + f, 'utf8'))).toEqual([])
  })

  it('index.html has none of them, nor "level"', () => {
    const html = readFileSync('index.html', 'utf8')
    expect(found(html)).toEqual([])
    expect(html).not.toMatch(/\blevels?\b/i)
  })

  it('catches a word when there is one', () => {
    expect(found("play: 'Play days',")).toEqual(['Play'])
    expect(found('"text": "Le jeu, puis un jeu de données."')).toEqual(['jeu'])
    expect(found("title: 'Fire Weather Playground',")).toEqual([])
  })
})
