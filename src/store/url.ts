import { MODES, type Mode } from './modes.ts'

export type Lang = 'en' | 'fr'

/** Reads `#mode=lab&lang=fr` (the legacy app used `#lang=fr`). */
export function readHash(hash: string): { mode?: Mode; lang?: Lang } {
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  const mode = p.get('mode')
  const lang = p.get('lang')
  return {
    mode: (MODES as readonly string[]).includes(mode ?? '') ? (mode as Mode) : undefined,
    lang: lang === 'en' || lang === 'fr' ? lang : undefined,
  }
}

/** True when a link carries a shared setup (share.ts), not just the mode and language. */
export const hasSetup = (hash: string): boolean => /[#&](src|q|mday)=/.test(hash)

export const writeHash = (mode: Mode, lang: Lang): string => `#mode=${mode}&lang=${lang}`

/** Language order of preference: link, then saved choice, then browser, as in the legacy app. */
export function pickLang(
  hashLang: Lang | undefined,
  saved: string | null,
  browser: readonly string[],
): Lang {
  if (hashLang) return hashLang
  if (saved === 'en' || saved === 'fr') return saved
  return /^fr/i.test(browser[0] ?? 'en') ? 'fr' : 'en'
}
