// Old vs new FWI strings (#48), English. Loaded on demand with the view.
import type { Widen } from './en.ts'

const clock = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h % 24 < 12 ? 'am' : 'pm'}`

export const compareEn = {
  clock,
  title: (day: string, what: string) => `${day}: ${what}`,
  older: 'Older FWI',
  newer: 'FWI2025',
  olderWhen: 'estimate for late afternoon',
  newerWhen: 'at 5 pm',
  legendOlder: 'Older FWI: one number a day',
  legendNewer: 'FWI2025: every hour',
  legendRain: 'Rain',
  compareAt: 'compare here: 5 pm',
  night: 'night',
  olderLine: (v: string) => `older FWI: ${v}`,
  peak: 'FWI2025 peak',
  peakAt: (v: string, h: number) => `${v} at ${clock(h)}`,
  active: 'Active burning',
  activeHelp: 'From the first to the last hour with an Initial Spread Index of 5 or more',
  hours: (n: number) => (n === 0 ? 'none' : `${n} h`),
  same: 'Close together',
  newerHigher: 'FWI2025 is higher',
  olderHigher: 'The older FWI is higher',
  whyLater: (mm: string) =>
    `${mm} mm of rain fell between 1 pm and 5 pm, after the older FWI took its reading. FWI2025 counts it right away. The older FWI counts it the next day.`,
  whyRain: (mm: string) =>
    `${mm} mm of rain fell in the 24 hours before 1 pm. The older FWI takes it off in one daily step. FWI2025 wets and dries the fuel hour by hour.`,
  whyDry:
    'The older FWI estimates the afternoon from one reading at 1 pm. FWI2025 follows the weather hour by hour, the night before included.',
  picks: 'Days worth a look',
  pickNewer: 'FWI2025 furthest above',
  pickOlder: 'Older FWI furthest above',
  pickActive: 'Longest active burning',
  edited: 'This view uses the weather as it was loaded. Your edits are not in it.',
  note: 'The older FWI uses 1 pm weather to estimate the late afternoon, so it is shown against FWI2025 at 5 pm. Neither is “the right answer”. The Fire lab uses the older FWI, because the fire behaviour system is built on it.',
  source: 'Source: FWI2025 code, Canadian Forest Service',
  chart: (day: string, older: string, newer: string, peak: string, at: string) =>
    `Fire Weather Index through ${day}. Older FWI ${older}. FWI2025 ${newer} at 5 pm, with a peak of ${peak} at ${at}.`,
  loading: 'Loading hourly weather…',
  failed: 'The hourly weather did not load. Check your connection and try again.',
  retry: 'Try again',
  daily: 'This season only has one weather reading a day. FWI2025 needs one every hour.',
  gaps: 'This season has gaps in its hourly weather, so FWI2025 can’t run on it.',
  open: 'Open a real season',
  notStarted: (day: string) => `Neither version has started yet. Both start on ${day}.`,
  never: 'Neither version starts in this season: it never gets warm enough.',
}

export type CompareStrings = Widen<typeof compareEn>
