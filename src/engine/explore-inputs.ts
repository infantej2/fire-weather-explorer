// What drives what's inputs and their starting values: the small part the app store needs
// in the first load. The maths (explore.ts) loads on demand with the mode.
import type { FuelType } from './fbp.ts'

/** The inputs the experiments' sliders move. */
export type ExploreKey = 'ws' | 'ffmc' | 'dmc' | 'dc' | 'isi' | 'bui' | 'rain'
/** One control of an experiment: a slider, or the fuel picker. */
export type ExploreControl = ExploreKey | 'fuel'

export interface ExploreInputs extends Record<ExploreKey, number> {
  fuel: FuelType
}

/** Starting values (legacy `P`). */
export const EXPLORE_DEFAULTS: Readonly<ExploreInputs> = {
  ws: 20,
  ffmc: 90,
  dmc: 40,
  dc: 300,
  isi: 10,
  bui: 60,
  rain: 5,
  fuel: 'C2',
}

export type TopicId = 'wind' | 'dry' | 'rain' | 'bui' | 'fwi' | 'fuel'
