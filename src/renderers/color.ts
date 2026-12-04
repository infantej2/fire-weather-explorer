// Colour helpers shared by the canvas renderers (legacy css, hex, mix, shade, pack).

export type RGB = [number, number, number]

/** A CSS custom property from the root element, trimmed. */
export const cssVar = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** `#rgb` or `#rrggbb` to [r, g, b]. */
export function hex(h: string): RGB {
  let s = h.trim().replace('#', '')
  if (s.length === 3)
    s = s
      .split('')
      .map((c) => c + c)
      .join('')
  const n = parseInt(s, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

export const shade = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k]

/** The little-endian RGBA word an ImageData Uint32 view expects. */
export const pack = (c: RGB): number =>
  ((255 << 24) | ((c[2] & 255) << 16) | ((c[1] & 255) << 8) | (c[0] & 255)) >>> 0
