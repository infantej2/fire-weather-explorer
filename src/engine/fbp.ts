import { fbp, type FbpOutput } from 'cffdrs'
import type { Site } from './types.ts'

/** FBP fuel type codes, in the order the Fire lab lists them. */
export const FUEL_TYPES = [
  'C1',
  'C2',
  'C3',
  'C4',
  'C5',
  'C6',
  'C7',
  'D1',
  'M1',
  'M2',
  'O1a',
  'O1b',
  'S1',
  'S2',
  'S3',
] as const
export type FuelType = (typeof FUEL_TYPES)[number]

/** Grass fuel load used for O-1 fuels, kg/m². */
export const GRASS_FUEL_LOAD = 0.35

export interface FireLabInput {
  fuel: FuelType
  ffmc: number
  bui: number
  /** Wind speed, km/h */
  ws: number
  /** Wind azimuth from the lab's direction control, degrees. Wrapped to 0–359 and passed to FBP as `waz`. */
  windDir: number
  /** Percent slope; upslope faces north (azimuth 0) */
  slope: number
  site: Site
  /** Day of year */
  jd: number
  /** Percent conifer (M-1, M-2) */
  pc: number
  /** Percent curing (O-1a, O-1b) */
  cur: number
  /** Minutes since ignition */
  et: number
}

export type FireLabResult = FbpOutput

/** Point-source fire, as the Fire lab runs it: accelerating, upslope north. */
export function runFbp(i: FireLabInput): FireLabResult {
  return fbp({
    fueltype: i.fuel,
    ffmc: i.ffmc,
    bui: i.bui,
    ws: i.ws,
    waz: (i.windDir + 360) % 360,
    ps: i.slope,
    saz: 0,
    lat: i.site.lat,
    lon: i.site.lon,
    elev: i.site.elev,
    jd: i.jd,
    pc: i.pc,
    cur: i.cur,
    gfl: GRASS_FUEL_LOAD,
    et: i.et,
    accel: 1,
  })
}
