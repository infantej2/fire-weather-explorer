// Saved settings, with the legacy app's keys so a returning visitor keeps them.
// Storage that is blocked, corrupt or edited by hand reads as nothing saved.

export function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore: private mode or storage full
  }
}

export function loadFlags(key: string): Record<string, boolean> {
  const o = load(key)
  return o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, boolean>) : {}
}

/** The legacy app stored the language as a bare string, not JSON. */
export function loadLang(): string | null {
  try {
    return localStorage.getItem('fwp-lang')
  } catch {
    return null
  }
}

export function saveLang(lang: string): void {
  try {
    localStorage.setItem('fwp-lang', lang)
  } catch {
    // ignore
  }
}
