// Map data loads on demand: nothing here is imported statically by the first screen.
// Each loader pulls its file with a dynamic import, so Vite puts it in its own chunk.
import { inflateRaw } from '../inflate.ts'
import { buildFireAreas, reportedFires, type FireAreas, type ReportedFire } from './areas.ts'
import { dangerStats, type DangerStats } from './danger.ts'
import { decodeFwiGrid, decodeHotspots } from './decode.ts'
import type {
  BaseMap,
  FwiGrid,
  FwiGridMeta,
  HotspotMeta,
  Hotspots,
  ReportedFires,
} from './types.ts'

export * from './types.ts'
export { fwiAt, fwiCell } from './decode.ts'
export * from './areas.ts'
export * from './danger.ts'

/** Fetches a bundled binary asset by URL. Swappable for tests. */
export type FetchBytes = (url: string) => Promise<Uint8Array>

const fetchBytes: FetchBytes = async (url) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`)
  return new Uint8Array(await r.arrayBuffer())
}

export async function loadBaseMap(): Promise<BaseMap> {
  return (await import('./basemap.json')).default as BaseMap
}

export async function loadReportedFires(): Promise<ReportedFires> {
  return (await import('./fires-2026.json')).default as ReportedFires
}

export async function loadHotspots(get: FetchBytes = fetchBytes): Promise<Hotspots> {
  const [meta, url] = await Promise.all([
    import('./hotspots.json').then((m) => m.default as HotspotMeta),
    import('./hotspots.bin?url').then((m) => m.default),
  ])
  return decodeHotspots(meta, await inflateRaw(await get(url)))
}

export async function loadFwiGrid(get: FetchBytes = fetchBytes): Promise<FwiGrid> {
  const [meta, url] = await Promise.all([
    import('./fwi-grid.json').then((m) => m.default as FwiGridMeta),
    import('./fwi-grid.bin?url').then((m) => m.default),
  ])
  return decodeFwiGrid(meta, await inflateRaw(await get(url)))
}

/** Everything Fire map draws: the base map, the reported fires and the fire areas built from the hotspots. */
export interface FireMapData {
  basemap: BaseMap
  fires: ReportedFire[]
  areas: FireAreas
}

export async function loadFireMap(get: FetchBytes = fetchBytes): Promise<FireMapData> {
  const [basemap, rf, hs] = await Promise.all([
    loadBaseMap(),
    loadReportedFires(),
    loadHotspots(get),
  ])
  const fires = reportedFires(rf)
  return { basemap, fires, areas: buildFireAreas(hs, fires) }
}

/** The daily FWI grid, for Danger vs fires' colours and tip, and its danger statistics. */
export interface MapDanger {
  grid: FwiGrid
  stats: DangerStats
}

/** Loads the daily FWI grid (about 2 MB) and counts each day's danger classes for the fire areas. */
export async function loadMapDanger(
  areas: FireAreas,
  get: FetchBytes = fetchBytes,
): Promise<MapDanger> {
  const grid = await loadFwiGrid(get)
  return { grid, stats: dangerStats(grid, areas) }
}
