import {
  FWI_NO_DATA,
  type FwiGrid,
  type FwiGridMeta,
  type HotspotMeta,
  type Hotspots,
} from './types.ts'

/** Bytes per hotspot block in the inflated buffer: x u16, y u16, first u8, last u8, cluster u32. */
export const HOTSPOT_BYTES = 10

/** Splits the inflated hotspot buffer into typed columns, as the legacy `load()` read it. */
export function decodeHotspots(meta: HotspotMeta, raw: Uint8Array): Hotspots {
  const n = meta.N
  if (raw.length !== n * HOTSPOT_BYTES) {
    throw new Error(`hotspots: expected ${n * HOTSPOT_BYTES} bytes, got ${raw.length}`)
  }
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  const x = new Int32Array(n)
  const y = new Int32Array(n)
  const cluster = new Uint32Array(n)
  for (let i = 0; i < n; i++) {
    x[i] = view.getUint16(i * 2, true) + meta.x0
    y[i] = view.getUint16(n * 2 + i * 2, true) + meta.y0
    cluster[i] = view.getUint32(n * 6 + i * 4, true)
  }
  const first = raw.slice(n * 4, n * 5)
  const last = raw.slice(n * 5, n * 6)
  return { meta, x, y, first, last, cluster }
}

/** Wraps the inflated FWI grid. Fails if the buffer is shorter than one day, as the legacy app did. */
export function decodeFwiGrid(meta: FwiGridMeta, raw: Uint8Array): FwiGrid {
  if (raw.length < meta.nx * meta.ny) throw new Error('fwi grid: short')
  return { meta, values: raw }
}

/** Cell index for map point (x, y) in km, or -1 outside the grid. */
export function fwiCell(m: FwiGridMeta, x: number, y: number): number {
  const i = Math.floor((x - m.x0) / m.G)
  const j = Math.floor((y - m.y0) / m.G)
  return i < 0 || j < 0 || i >= m.nx || j >= m.ny ? -1 : j * m.nx + i
}

/** FWI on season day `day` at map point (x, y), or FWI_NO_DATA. */
export function fwiAt(g: FwiGrid | null, day: number, x: number, y: number): number {
  if (!g) return FWI_NO_DATA
  const c = fwiCell(g.meta, x, y)
  return c < 0 ? FWI_NO_DATA : (g.values[day * g.meta.nx * g.meta.ny + c] ?? FWI_NO_DATA)
}
