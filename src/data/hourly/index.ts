// Hourly weather for the bundled real seasons, packed by scripts/fetch-hourly.mjs. Loads on demand.
import type { HourlyColumns } from '../../engine/compare.ts'
import { inflateRaw } from '../inflate.ts'

/** Hours in a file: March 31 00:00 GMT to October 2 23:00 GMT */
export const FILE_HOURS = 186 * 24

const FILES = import.meta.glob<string>('./*.bin', { query: '?url', import: 'default' })

async function fetchBytes(url: string): Promise<Uint8Array> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`)
  return new Uint8Array(await r.arrayBuffer())
}

/** Reads one inflated file: four columns, little-endian. */
export function decodeHourly(bytes: Uint8Array): HourlyColumns {
  const n = FILE_HOURS
  if (bytes.byteLength !== n * 7) throw new Error(`hourly file has ${bytes.byteLength} bytes`)
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const col = (read: (i: number) => number) => Array.from({ length: n }, (_, i) => read(i))
  return {
    T: col((i) => v.getInt16(i * 2, true) / 10),
    H: col((i) => v.getUint8(n * 2 + i)),
    W: col((i) => v.getUint16(n * 3 + i * 2, true) / 10),
    R: col((i) => v.getUint16(n * 5 + i * 2, true) / 10),
  }
}

/** Hourly weather of a bundled season. */
export async function loadHourly(id: string): Promise<HourlyColumns> {
  const file = FILES[`./${id}.bin`]
  if (!file) throw new Error(`no hourly weather for ${id}`)
  return decodeHourly(await inflateRaw(await fetchBytes(await file())))
}
