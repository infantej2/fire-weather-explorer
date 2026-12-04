/** FWI danger classes, low to extreme. A value belongs to the first class whose `max` it is below. */
export const DANGER_CLASSES = [
  { key: 'low', max: 5 },
  { key: 'moderate', max: 10 },
  { key: 'high', max: 20 },
  { key: 'veryHigh', max: 30 },
  { key: 'extreme', max: Infinity },
] as const

export type DangerKey = (typeof DANGER_CLASSES)[number]['key']

/** Index (0 = low ... 4 = extreme) of the danger class for an FWI value. NaN gives -1. */
export function dangerClass(fwi: number): number {
  return DANGER_CLASSES.findIndex((c) => fwi < c.max)
}
