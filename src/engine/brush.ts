import type { DayWeather } from './types.ts'

/** Weather brushes: each turns a day into a new day. */
export const BRUSHES = {
  /** 10 mm rain */
  soak: (d: DayWeather): DayWeather => ({
    T: Math.min(d.T, 14),
    H: Math.max(d.H, 85),
    W: d.W,
    R: 10,
  }),
  /** 2 mm drizzle */
  drizzle: (d: DayWeather): DayWeather => ({
    T: Math.min(d.T, 15),
    H: Math.max(d.H, 75),
    W: d.W,
    R: 2,
  }),
  /** Hot and dry */
  hot: (): DayWeather => ({ T: 32, H: 18, W: 20, R: 0 }),
  /** Mild day */
  calm: (): DayWeather => ({ T: 18, H: 45, W: 10, R: 0 }),
} as const

export type BrushKey = keyof typeof BRUSHES

export function applyBrush(day: DayWeather, brush: BrushKey): DayWeather {
  return BRUSHES[brush](day)
}
