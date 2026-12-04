// The 2026 fire areas behind Fire map and Danger vs fires: satellite hotspot blocks grouped into
// fire areas, with the daily totals, pulses and reported-fire matches the map draws and counts.
// A port of the legacy `fmap` set-up and `load()` (legacy/index.html, EN copy lines 5244–5334),
// in the same order, so every array matches the legacy page value for value.
import { MAP_DAYS, MAP_DOY0 } from '../map-calendar.ts'
import type { Hotspots, ReportedFires } from './types.ts'

export { MAP_DAYS, MAP_DOY0, MAP_YEAR, mapDate } from '../map-calendar.ts'

const D2R = Math.PI / 180
// Lambert conformal conic, km, y down (same projection as the data)
const p1 = 49 * D2R
const p2 = 77 * D2R
const p0 = 63.390675 * D2R
const L0 = -91.866667 * D2R
const RE = 6371
const NN =
  Math.log(Math.cos(p1) / Math.cos(p2)) /
  Math.log(Math.tan(Math.PI / 4 + p2 / 2) / Math.tan(Math.PI / 4 + p1 / 2))
const FF = (Math.cos(p1) * Math.pow(Math.tan(Math.PI / 4 + p1 / 2), NN)) / NN
const R0 = FF / Math.pow(Math.tan(Math.PI / 4 + p0 / 2), NN)

/** Longitude and latitude to map km (x east, y down). */
export function project(lon: number, lat: number): [number, number] {
  const r = FF / Math.pow(Math.tan(Math.PI / 4 + (lat * D2R) / 2), NN)
  const th = NN * (lon * D2R - L0)
  return [r * Math.sin(th) * RE, -(R0 - r * Math.cos(th)) * RE]
}

/** Canada's extent on the map, km. */
export const CANADA = { x0: -2500, x1: 2806, y0: -2233, y1: 2333 }

/** Cause codes of the reported fires: N lightning, H people, U undetermined. */
export type FireCause = 'N' | 'H' | 'U' | string

export interface ReportedFire {
  id: number
  lat: number
  lon: number
  ha: number
  x: number
  y: number
  cause: FireCause
  /** Agency code (province, territory or PC) */
  ag: string
  /** True when the report gives a start date */
  known: boolean
  /** Season day of the reported start, or null */
  d: number | null
}

export function reportedFires(rf: ReportedFires): ReportedFire[] {
  return rf.rows.map(([lat, lon, ha, doy, cause, ag], id) => {
    const [x, y] = project(lon, lat)
    return { id, lat, lon, ha, x, y, cause, ag, known: doy > 1, d: doy > 1 ? doy - MAP_DOY0 : null }
  })
}

/** The 12 largest reported fires, largest first. */
export const biggestFires = (fires: ReportedFire[]): ReportedFire[] =>
  fires
    .slice()
    .sort((a, b) => b.ha - a.ha)
    .slice(0, 12)

/** One fire area's growth on one day: a pulse runs from (x, y) out to radius R. */
export interface Pulse {
  c: number
  R: number
  n: number
  x: number
  y: number
}

export interface FireAreas {
  /** Blocks, including the filled holes (sorted by first day, then fire area) */
  N: number
  X: Int32Array
  Yc: Int32Array
  /** First and last season day with heat */
  F1: Uint8Array
  L1: Uint8Array
  /** Fire area of each block */
  CI: Uint32Array
  /** 1 for a filled hole (drawn, never counted) */
  FL: Uint8Array
  /** Time the block appears: its first day plus how far its pulse has to run */
  RT: Float32Array
  /** Number of fire areas */
  nc: number
  /** Root block of each area, and its size in blocks */
  RX: Float32Array
  RY: Float32Array
  SZ: Uint32Array
  /** First and last day each area had heat (255 / 0 if never) */
  CF: Uint8Array
  CL: Uint8Array
  /** Cause of the matched reported fire: 1 lightning, 2 people, 0 other or none */
  CC: Uint8Array
  /** Matched reported fire id, or -1 */
  REP: Int32Array
  /** km² newly seen each day, the running total, and the areas with heat each day */
  newKm: number[]
  cumKm: number[]
  activeN: number[]
  pulses: Pulse[][]
  /** Block index at key x * 8192 + y */
  cellAt: Map<number, number>
  /** Areas first seen on each day */
  starts: number[][]
  /** Bounding box of each area: x0, y0, x1, y1 */
  BB: Float32Array
}

/** Key of a block in `cellAt`, as the legacy map used. */
export const cellKey = (x: number, y: number): number => x * 8192 + y

interface Hole {
  x: number
  y: number
  l: number[]
}

/** Builds the fire areas from the decoded hotspots and matches them to the reported fires. */
export function buildFireAreas(hs: Hotspots, fires: ReportedFire[]): FireAreas {
  const ND = MAP_DAYS
  const { nc, roots } = hs.meta
  const N0 = hs.meta.N
  const CC = new Uint8Array(nc)
  const REP = new Int32Array(nc).fill(-1)
  const RX = new Float32Array(nc)
  const RY = new Float32Array(nc)
  const SZ = new Uint32Array(nc)
  const CF = new Uint8Array(nc).fill(255)
  const CL = new Uint8Array(nc)
  for (let c = 0; c < nc; c++) {
    RX[c] = roots[c * 3]!
    RY[c] = roots[c * 3 + 1]!
    SZ[c] = roots[c * 3 + 2]!
  }
  const newKm: number[] = new Array<number>(ND).fill(0)
  const cumKm: number[] = []
  const activeN: number[] = new Array<number>(ND).fill(0)
  const pulses: Pulse[][] = Array.from({ length: ND }, () => [])
  const cellAt = new Map<number, number>()
  const starts: number[][] = []
  const BB = new Float32Array(nc * 4)

  const xa = Array.from(hs.x)
  const ya = Array.from(hs.y)
  const f1 = hs.first
  const l1 = hs.last
  const ci = hs.cluster

  // fill small holes inside a burned area (an empty block with 5+ neighbours of the same fire), for the picture only
  const occ = new Map<number, number>()
  for (let i = 0; i < N0; i++) occ.set(xa[i]! * 8192 + ya[i]!, i)
  const cand = new Map<number, Hole>()
  for (let i = 0; i < N0; i++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue
        const k = (xa[i]! + dx) * 8192 + ya[i]! + dy
        if (occ.has(k)) continue
        let h = cand.get(k)
        if (!h) cand.set(k, (h = { x: xa[i]! + dx, y: ya[i]! + dy, l: [] }))
        h.l.push(i)
      }
  const add: [number, number, number, number, number][] = []
  cand.forEach((h) => {
    if (h.l.length < 5) return
    const byc = new Map<number, number[]>()
    h.l.forEach((i) => {
      const g = byc.get(ci[i]!)
      if (g) g.push(i)
      else byc.set(ci[i]!, [i])
    })
    let g: number[] | null = null
    byc.forEach((v) => {
      if (!g || v.length > g.length) g = v
    })
    const best = g as number[] | null
    if (!best || best.length < 5) return
    const fs = best.map((i) => f1[i]!).sort((p, q) => p - q)
    const ls = best.map((i) => l1[i]!).sort((p, q) => q - p)
    const F = fs[4]!
    add.push([h.x, h.y, F, Math.max(F, ls[4]!), ci[best[0]!]!])
  })
  const M = N0 + add.length
  const ord = Array.from({ length: M }, (_, i) => i)
  const gf = (i: number) => (i < N0 ? f1[i]! : add[i - N0]![2])
  const gc = (i: number) => (i < N0 ? ci[i]! : add[i - N0]![4])
  ord.sort((p, q) => gf(p) - gf(q) || gc(p) - gc(q))
  const X = new Int32Array(M)
  const Yc = new Int32Array(M)
  const F1 = new Uint8Array(M)
  const L1 = new Uint8Array(M)
  const CI = new Uint32Array(M)
  const FL = new Uint8Array(M)
  const RT = new Float32Array(M)
  ord.forEach((j, i) => {
    if (j < N0) {
      X[i] = xa[j]!
      Yc[i] = ya[j]!
      F1[i] = f1[j]!
      L1[i] = l1[j]!
      CI[i] = ci[j]!
    } else {
      const q = add[j - N0]!
      X[i] = q[0]
      Yc[i] = q[1]
      F1[i] = q[2]
      L1[i] = q[3]
      CI[i] = q[4]
      FL[i] = 1
    }
  })
  const N = M

  // each day's pulse starts from the middle of that fire as it burns that day (old live blocks plus the new ones)
  const keys = new Set<number>()
  for (let i = 0; i < N; i++) keys.add(CI[i]! * ND + F1[i]!)
  const cen = new Map<number, [number, number, number]>()
  for (let i = 0; i < N; i++) {
    const c = CI[i]!
    for (let d = F1[i]!; d <= L1[i]!; d++) {
      const k = c * ND + d
      if (!keys.has(k)) continue
      let v = cen.get(k)
      if (!v) cen.set(k, (v = [0, 0, 0]))
      v[0] += X[i]! + 0.5
      v[1] += Yc[i]! + 0.5
      v[2]++
    }
  }
  cen.forEach((v) => {
    v[0] /= v[2]
    v[1] /= v[2]
  })
  const dist = new Float32Array(N)
  const Rmax = new Map<number, number>()
  for (let i = 0; i < N; i++) {
    const c = CI[i]!
    const k = c * ND + F1[i]!
    const v = cen.get(k)!
    dist[i] = Math.hypot(X[i]! + 0.5 - v[0], Yc[i]! + 0.5 - v[1])
    Rmax.set(k, Math.max(Rmax.get(k) || 0, dist[i]!))
    if (!FL[i]) newKm[F1[i]!]!++
    if (F1[i]! < CF[c]!) CF[c] = F1[i]!
    if (L1[i]! > CL[c]!) CL[c] = L1[i]!
    cellAt.set(X[i]! * 8192 + Yc[i]!, i)
  }
  // each cell appears when its fire's pulse for that day reaches it
  for (let i = 0; i < N; i++) {
    const R = Rmax.get(CI[i]! * ND + F1[i]!)!
    RT[i] = F1[i]! + 0.85 * (R > 0 ? dist[i]! / R : 0)
  }
  const cnt = new Map<number, number>()
  for (let i = 0; i < N; i++) {
    const k = CI[i]! * ND + F1[i]!
    cnt.set(k, (cnt.get(k) || 0) + 1)
  }
  cnt.forEach((n, k) => {
    const c = Math.floor(k / ND)
    const d = k % ND
    const v = cen.get(k)!
    pulses[d]!.push({ c, R: Math.max(0.5, Rmax.get(k)!), n, x: v[0], y: v[1] })
  })
  for (let c = 0; c < nc; c++) {
    for (let d = CF[c]!; d <= CL[c]!; d++) activeN[d]!++
    BB[c * 4] = BB[c * 4 + 1] = 1e9
    BB[c * 4 + 2] = BB[c * 4 + 3] = -1e9
  }
  for (let i = 0; i < N; i++) {
    const q = CI[i]! * 4
    BB[q] = Math.min(BB[q]!, X[i]!)
    BB[q + 1] = Math.min(BB[q + 1]!, Yc[i]!)
    BB[q + 2] = Math.max(BB[q + 2]!, X[i]! + 1)
    BB[q + 3] = Math.max(BB[q + 3]!, Yc[i]! + 1)
  }
  // match each reported fire to the satellite fire area that started near it, at about the same time
  // (the nearest block seen within 6 km of the report, within 10 days of its date)
  fires.forEach((f) => {
    let best = -1
    let bd = 1e9
    const fx0 = Math.floor(f.x)
    const fy0 = Math.floor(f.y)
    for (let dy = -6; dy <= 6; dy++)
      for (let dx = -6; dx <= 6; dx++) {
        const i = cellAt.get((fx0 + dx) * 8192 + fy0 + dy)
        if (i === undefined || FL[i]) continue
        if (f.known && Math.abs(F1[i]! - f.d!) > 10) continue
        const dd = dx * dx + dy * dy
        if (dd < bd) {
          bd = dd
          best = CI[i]!
        }
      }
    if (best >= 0 && (REP[best]! < 0 || fires[REP[best]!]!.ha < f.ha)) {
      REP[best] = f.id
      CC[best] =
        f.known && Math.abs(CF[best]! - f.d!) <= 5
          ? f.cause === 'N'
            ? 1
            : f.cause === 'H'
              ? 2
              : 0
          : 0
    }
  })
  for (let d = 0; d < ND; d++) starts[d] = []
  for (let c = 0; c < nc; c++) if (CF[c]! < ND) starts[CF[c]!]!.push(c)
  let s = 0
  for (let d = 0; d < ND; d++) {
    s += newKm[d]!
    cumKm.push(s)
  }
  return {
    N,
    X,
    Yc,
    F1,
    L1,
    CI,
    FL,
    RT,
    nc,
    RX,
    RY,
    SZ,
    CF,
    CL,
    CC,
    REP,
    newKm,
    cumKm,
    activeN,
    pulses,
    cellAt,
    starts,
    BB,
  }
}

/** A fire area's km² with heat on day d, seen up to day d, and in the whole season (filled holes not counted). */
export function areaStats(
  a: FireAreas,
  c: number,
  d: number,
): { now: number; tot: number; all: number } {
  let now = 0
  let tot = 0
  let all = 0
  for (let i = 0; i < a.N; i++) {
    if (a.CI[i] !== c || a.FL[i]) continue
    all++
    if (a.F1[i]! <= d) {
      tot++
      if (a.L1[i]! >= d) now++
    }
  }
  return { now, tot, all }
}
