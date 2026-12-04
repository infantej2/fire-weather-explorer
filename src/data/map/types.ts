/**
 * Map coordinates are kilometres on a Lambert conformal conic projection of Canada
 * (standard parallels 49° and 77°), as the legacy map used.
 */

/** Base map: provinces and territories, other land, lakes. Rings are delta-encoded x,y pairs. */
export interface BaseMap {
  /** Province and territory codes, in the same order as `prov` */
  ids: string[]
  /** Rings per province: each ring is [x0, y0, dx1, dy1, dx2, dy2, ...] */
  prov: number[][][]
  other: number[][]
  lakes: number[][]
}

/** One reported 2026 fire: [lat, lon, hectares, start day of year, cause, agency]. */
export type ReportedFireRow = [number, number, number, number, string, string]

export interface ReportedFires {
  columns: ['lat', 'lon', 'hectares', 'startDayOfYear', 'cause', 'agency']
  rows: ReportedFireRow[]
}

/** Metadata of the 2026 hotspot set. Points sit on a km block grid. */
export interface HotspotMeta {
  /** Number of hotspot blocks */
  N: number
  x0: number
  y0: number
  /** Number of clusters */
  nc: number
  /** Per cluster: root x, root y, size (3 numbers per cluster) */
  roots: number[]
}

/** Decoded hotspot blocks, one entry per block (length N). */
export interface Hotspots {
  meta: HotspotMeta
  /** Block x, km */
  x: Int32Array
  /** Block y, km */
  y: Int32Array
  /** First season day the block burned (as stored by the legacy app) */
  first: Uint8Array
  /** Last season day the block burned (as stored by the legacy app) */
  last: Uint8Array
  /** Cluster index of the block */
  cluster: Uint32Array
}

/** Metadata of the daily 2026 FWI grid. */
export interface FwiGridMeta {
  nx: number
  ny: number
  /** Cell size, km */
  G: number
  x0: number
  y0: number
  days: number
  /** Season days with no data */
  miss: number[]
}

/** Daily FWI grid: values[day * nx * ny + j * nx + i], FWI rounded, 255 = no data. */
export interface FwiGrid {
  meta: FwiGridMeta
  values: Uint8Array
}

/** Grid value meaning "no data" (water, outside Canada, or a missing day). */
export const FWI_NO_DATA = 255
