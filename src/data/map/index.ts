// Map data loads on demand: nothing here is imported statically by the first screen.
// Each loader pulls its file with a dynamic import, so Vite puts it in its own chunk.
import { inflateRaw } from '../inflate.ts'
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
