// Danger statistics for the map's 2026 season: each day's share of the FWI map in each danger
// class, and the new fire area seen that day by the class of the place it burned.
// A port of the legacy `fcls`, `dgStats` and the sums in `renderDgPanel` (legacy/index.html, EN
// copy lines 5277–5284 and 5656–5660).
import { MAP_DAYS } from '../map-calendar.ts'
import type { FireAreas } from './areas.ts'
import { fwiAt } from './decode.ts'
import { FWI_NO_DATA, type FwiGrid } from './types.ts'

/** Danger class of a grid value: 0 Low (under 5) … 4 Extreme (30 and up), −1 no value. */
export const gridClass = (v: number): number =>
  v === FWI_NO_DATA ? -1 : v < 5 ? 0 : v < 10 ? 1 : v < 20 ? 2 : v < 30 ? 3 : 4

export interface DangerStats {
  /** Per day: share of rated cells in each of the 5 classes, or null if no map was published */
  share: (number[] | null)[]
  /** Per day: km² newly seen in each class that day (index 5: no rating there) */
  fresh: number[][]
}

export function dangerStats(grid: FwiGrid, a: FireAreas): DangerStats {
  const FNC = grid.meta.nx * grid.meta.ny
  const v = grid.values
  const share: (number[] | null)[] = []
  const fresh: number[][] = []
  for (let d = 0; d < MAP_DAYS; d++) {
    const n = [0, 0, 0, 0, 0]
    let t = 0
    for (let g = 0; g < FNC; g++) {
      const c = gridClass(v[d * FNC + g]!)
      if (c >= 0) {
        n[c]!++
        t++
      }
    }
    share.push(t ? n.map((x) => x / t) : null)
    fresh.push([0, 0, 0, 0, 0, 0])
  }
  for (let i = 0; i < a.N; i++) {
    if (a.FL[i]) continue
    const c = gridClass(fwiAt(grid, a.F1[i]!, a.X[i]! + 0.5, a.Yc[i]! + 0.5))
    fresh[a.F1[i]!]![c < 0 ? 5 : c]!++
  }
  return { share, fresh }
}

/**
 * From April 1 to day `d`: the map's average share in each danger class (over the days with a map)
 * and the new fire area in each class (index 5: no rating), in km² and as shares (legacy `renderDgPanel`).
 */
export function dangerSoFar(st: DangerStats, d: number) {
  const area = [0, 0, 0, 0, 0]
  const fire = [0, 0, 0, 0, 0, 0]
  let nd = 0
  for (let e = 0; e <= d; e++) {
    const s = st.share[e]
    if (s) {
      s.forEach((v, c) => (area[c]! += v))
      nd++
    }
    st.fresh[e]!.forEach((v, c) => (fire[c]! += v))
  }
  const ft = fire.reduce((p, q) => p + q, 0)
  return {
    fire,
    total: ft,
    area: area.map((v) => (nd ? v / nd : 0)),
    share: fire.map((v) => (ft ? v / ft : 0)),
  }
}
