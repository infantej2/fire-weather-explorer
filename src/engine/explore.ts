// What drives what: the experiment maths (legacy module `explore`: P, SPEC, DAMP, after, rainPct,
// ros, TOPICS, fuelSet, lineData). Text-free: labels, readouts and sentences are built in
// src/i18n from the numbers here.
import { bui, dc, dmc, fbp, ffmc, fwi, isi, type FbpOutput } from 'cffdrs'
import { dangerClass } from './danger.ts'
import { GRASS_FUEL_LOAD, type FuelType } from './fbp.ts'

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

/** Slider ranges (legacy `SPEC`, without labels and formats). */
export const EXPLORE_SPEC: Readonly<
  Record<ExploreKey, { min: number; max: number; step: number }>
> = {
  ws: { min: 0, max: 60, step: 1 },
  ffmc: { min: 60, max: 99, step: 0.5 },
  dmc: { min: 0, max: 150, step: 1 },
  dc: { min: 0, max: 800, step: 5 },
  isi: { min: 0, max: 40, step: 0.5 },
  bui: { min: 0, max: 200, step: 1 },
  rain: { min: 0, max: 40, step: 0.5 },
}

/** The fixed cool, damp June day of the rain experiment: °C, % RH, km/h, month. */
export const DAMP = { T: 15, H: 80, W: 10, mon: 6 } as const

/** The seven fuel types the fuel experiment always draws. */
export const FUEL_SET: readonly FuelType[] = ['C2', 'C3', 'C4', 'D1', 'M2', 'O1b', 'S1']

/** Next day's code after `R` mm of rain on the DAMP day, from yesterday's value `v`. */
export function afterRain(k: 'ffmc' | 'dmc' | 'dc', v: number, R: number): number {
  if (k === 'ffmc') return ffmc(v, DAMP.T, DAMP.H, DAMP.W, R)
  if (k === 'dmc') return dmc(v, DAMP.T, DAMP.H, R, 55, DAMP.mon)
  return dc(v, DAMP.T, DAMP.H, R, 55, DAMP.mon)
}

/** How much lower (%) tomorrow's code is after `R` mm than after a dry day. */
export function rainPct(P: ExploreInputs, k: 'ffmc' | 'dmc' | 'dc', R: number): number {
  const dry = afterRain(k, P[k], 0)
  return dry > 0 ? 100 * (1 - afterRain(k, P[k], R) / dry) : 0
}

/** FBP on flat ground, wind from the north, at the experiment's fixed site and date. */
export function exploreRos(P: ExploreInputs, fuel: FuelType, ws: number): FbpOutput {
  return fbp({
    fueltype: fuel,
    ffmc: P.ffmc,
    bui: P.bui,
    ws,
    waz: 0,
    ps: 0,
    saz: 0,
    lat: 55,
    lon: -115,
    elev: 600,
    jd: 152,
    pc: 50,
    cur: 80,
    gfl: GRASS_FUEL_LOAD,
    et: 60,
    accel: 1,
  })
}

/** The fuels drawn: the seven, plus the chosen one when it is not among them. */
export const fuelSet = (P: ExploreInputs): FuelType[] =>
  FUEL_SET.includes(P.fuel) ? [...FUEL_SET] : [...FUEL_SET, P.fuel]

// ---- experiments

export type TopicId = 'wind' | 'dry' | 'rain' | 'bui' | 'fwi' | 'fuel'

/** What a line's end label says; src/i18n turns it into text. */
export type LineLabel =
  | { k: 'ffmc'; v: number; mine: boolean }
  | { k: 'ws'; v: number }
  | { k: 'code'; v: 'ffmc' | 'dmc' | 'dc' }
  | { k: 'fuel'; v: FuelType }

export interface Curve {
  v: (x: number) => number
  /** Stroke colour (a CSS value) */
  c: string
  /** Stroke width: 3 marks the user's own line */
  w: number
  lab: LineLabel
}

interface TopicBase {
  id: TopicId
  x: ExploreKey
  ctl: ExploreControl[]
}
export interface LineTopic extends TopicBase {
  kind: 'line'
  ys: (P: ExploreInputs) => [number, number]
  lines: (P: ExploreInputs) => Curve[]
  /** Rain thresholds: [mm, code, colour] */
  vlines?: readonly (readonly [number, 'ffmc' | 'dmc' | 'dc', string])[]
}
export interface HeatTopic extends TopicBase {
  kind: 'heat'
  y: ExploreKey
  f: (a: number, b: number) => number
  /** Ramp top for continuous maps; absent when coloured by danger class */
  max?: number
  classes?: boolean
}
export type Topic = LineTopic | HeatTopic

const MUTED = 'var(--muted)'
const FIRE = 'var(--fire)'

export const TOPICS: readonly Topic[] = [
  {
    id: 'wind',
    x: 'ws',
    ctl: ['ws', 'ffmc'],
    kind: 'line',
    ys: (P) => [0, Math.max(40, Math.ceil(isi(Math.max(P.ffmc, 95), 60) / 10) * 10)],
    lines: (P) =>
      [80, 85, 90, 95]
        .filter((f) => Math.abs(f - P.ffmc) > 0.6)
        .map((f): Curve => ({
          v: (x) => isi(f, x),
          c: MUTED,
          w: 1.5,
          lab: { k: 'ffmc', v: f, mine: false },
        }))
        .concat([
          { v: (x) => isi(P.ffmc, x), c: FIRE, w: 3, lab: { k: 'ffmc', v: P.ffmc, mine: true } },
        ]),
  },
  {
    id: 'dry',
    x: 'ffmc',
    ctl: ['ffmc', 'ws'],
    kind: 'line',
    ys: (P) => [0, Math.max(30, Math.ceil(isi(99, Math.max(P.ws, 40)) / 10) * 10)],
    lines: (P) =>
      [0, 10, 20, 30, 40]
        .filter((w) => w !== P.ws)
        .map((w): Curve => ({ v: (x) => isi(x, w), c: MUTED, w: 1.5, lab: { k: 'ws', v: w } }))
        .concat([{ v: (x) => isi(x, P.ws), c: FIRE, w: 3, lab: { k: 'ws', v: P.ws } }]),
  },
  {
    id: 'rain',
    x: 'rain',
    ctl: ['rain', 'ffmc', 'dmc', 'dc'],
    kind: 'line',
    ys: () => [0, 100],
    vlines: [
      [0.5, 'ffmc', FIRE],
      [1.5, 'dmc', 'var(--c2)'],
      [2.8, 'dc', 'var(--c1)'],
    ],
    lines: (P) =>
      (
        [
          ['ffmc', FIRE],
          ['dmc', 'var(--c2)'],
          ['dc', 'var(--c1)'],
        ] as const
      ).map(([k, c]) => ({ v: (x) => rainPct(P, k, x), c, w: 3, lab: { k: 'code', v: k } })),
  },
  {
    id: 'bui',
    x: 'dmc',
    y: 'dc',
    ctl: ['dmc', 'dc'],
    kind: 'heat',
    f: (a, b) => bui(a, b),
    max: 200,
  },
  {
    id: 'fwi',
    x: 'isi',
    y: 'bui',
    ctl: ['isi', 'bui'],
    kind: 'heat',
    f: (a, b) => fwi(a, b),
    classes: true,
  },
  {
    id: 'fuel',
    x: 'ws',
    ctl: ['ws', 'ffmc', 'bui', 'fuel'],
    kind: 'line',
    ys: (P) => {
      let m = 0
      fuelSet(P).forEach((f) => {
        m = Math.max(m, exploreRos(P, f, 60).ros)
      })
      return [0, Math.max(10, Math.ceil(m / 10) * 10)]
    },
    lines: (P) =>
      fuelSet(P).map((f) => ({
        v: (x) => exploreRos(P, f, x).ros,
        c: f === P.fuel ? FIRE : MUTED,
        w: f === P.fuel ? 3 : 1.5,
        lab: { k: 'fuel', v: f },
      })),
  },
]

export const topicById = (id: TopicId): Topic => TOPICS.find((t) => t.id === id)!

/** x positions a line experiment samples (legacy lineData): 161 for rain's steps, else 61. */
export function sampleXs(t: LineTopic): number[] {
  const s = EXPLORE_SPEC[t.x]
  const n = t.id === 'rain' ? 161 : 61
  const xs: number[] = []
  for (let i = 0; i < n; i++) xs.push(s.min + ((s.max - s.min) * i) / (n - 1))
  return xs
}

// ---- the numbers under the chart: readout and sentences (legacy read and ins)

export interface WindFacts {
  ffmc: number
  isi: number
  /** Wind the sentence starts from, at most 50 km/h */
  w: number
  /** ISI multiplier for 10 km/h more */
  mult: number
}
export interface DryFacts {
  ffmc: number
  ws: number
  isi: number
  /** Fine litter moisture, % */
  m: number
  m80: number
  m90: number
  /** FFMC the third comparison starts from (at most 94) and its multiplier */
  f: number
  mf: number
}
export interface RainFacts {
  rain: number
  ffmc: number
  dmc: number
  dc: number
}
export interface BuiFacts {
  bui: number
  d: number
  md: number
  c: number
  mc: number
}
export interface FwiFacts {
  fwi: number
  /** Danger class index, 0 = low */
  cls: number
  mi: number
  mb: number
}
export interface FuelFacts {
  ws: number
  fuel: FuelType
  ros: number
  ft: 'S' | 'I' | 'C'
  fast: FuelType
  fastRos: number
  slow: FuelType
  slowRos: number
  /** Spread multiplier of the last 10 km/h */
  last: number
}
export interface TopicFacts {
  wind: WindFacts
  dry: DryFacts
  rain: RainFacts
  bui: BuiFacts
  fwi: FwiFacts
  fuel: FuelFacts
}

export function windFacts(P: ExploreInputs): WindFacts {
  const w = Math.min(P.ws, 50)
  return { ffmc: P.ffmc, isi: isi(P.ffmc, P.ws), w, mult: isi(P.ffmc, w + 10) / isi(P.ffmc, w) }
}

export function dryFacts(P: ExploreInputs): DryFacts {
  const f = Math.min(P.ffmc, 94)
  return {
    ffmc: P.ffmc,
    ws: P.ws,
    isi: isi(P.ffmc, P.ws),
    m: (147.27723 * (101 - P.ffmc)) / (59.5 + P.ffmc),
    m80: isi(85, P.ws) / isi(80, P.ws),
    m90: isi(95, P.ws) / isi(90, P.ws),
    f,
    mf: isi(f + 5, P.ws) / isi(f, P.ws),
  }
}

export function rainFacts(P: ExploreInputs): RainFacts {
  return {
    rain: P.rain,
    ffmc: rainPct(P, 'ffmc', P.rain),
    dmc: rainPct(P, 'dmc', P.rain),
    dc: rainPct(P, 'dc', P.rain),
  }
}

export function buiFacts(P: ExploreInputs): BuiFacts {
  const b = bui(P.dmc, P.dc)
  const d = Math.max(P.dmc, 1)
  const c = Math.max(P.dc, 5)
  return {
    bui: b,
    d,
    md: bui(2 * d, P.dc) / Math.max(b, 0.01),
    c,
    mc: bui(P.dmc, 2 * c) / Math.max(b, 0.01),
  }
}

export function fwiFacts(P: ExploreInputs): FwiFacts {
  const raw = fwi(P.isi, P.bui)
  const v = Math.max(raw, 0.01)
  return {
    fwi: raw,
    cls: dangerClass(raw),
    mi: fwi(P.isi * 1.2, P.bui) / v,
    mb: fwi(P.isi, P.bui * 1.2) / v,
  }
}

export function fuelFacts(P: ExploreInputs): FuelFacts {
  const r = fuelSet(P)
    .map((f): [FuelType, number] => [f, exploreRos(P, f, P.ws).ros])
    .sort((a, b) => b[1] - a[1])
  const me = exploreRos(P, P.fuel, P.ws)
  const me0 = exploreRos(P, P.fuel, Math.max(P.ws - 10, 0)).ros
  const fast = r[0]!
  const slow = r[r.length - 1]!
  return {
    ws: P.ws,
    fuel: P.fuel,
    ros: me.ros,
    ft: me.ft as FuelFacts['ft'],
    fast: fast[0],
    fastRos: fast[1],
    slow: slow[0],
    slowRos: slow[1],
    last: me.ros / Math.max(me0, 0.01),
  }
}

export const FACTS: { [K in TopicId]: (P: ExploreInputs) => TopicFacts[K] } = {
  wind: windFacts,
  dry: dryFacts,
  rain: rainFacts,
  bui: buiFacts,
  fwi: fwiFacts,
  fuel: fuelFacts,
}

/**
 * Inputs from a season day, rounded to the sliders' steps (legacy exLoad). Takes that day's
 * codes and weather.
 */
export function inputsFromDay(
  P: ExploreInputs,
  codes: { ffmc: number; dmc: number; dc: number; isi: number; bui: number },
  wx: { W: number; R: number },
): ExploreInputs {
  return {
    ...P,
    ws: wx.W,
    ffmc: Math.round(codes.ffmc * 2) / 2,
    dmc: Math.round(codes.dmc),
    dc: Math.round(codes.dc / 5) * 5,
    isi: Math.round(codes.isi * 2) / 2,
    bui: Math.round(codes.bui),
    rain: wx.R,
  }
}
