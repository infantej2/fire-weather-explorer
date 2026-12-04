/** Seeded linear congruential generator, as in the legacy app. Returns values in [0, 1). */
export function rng(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Standard normal sample (Box–Muller) from a uniform generator. */
export function gauss(r: () => number): number {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())
}

/** Round to one decimal place. */
export const round1 = (v: number): number => Math.round(v * 10) / 10

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
