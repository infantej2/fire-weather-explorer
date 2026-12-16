// Downloads the hourly weather behind the bundled real seasons (ERA5 through Open-Meteo, CC BY 4.0)
// and packs it for the old vs new FWI view (#48). Needs the internet; run it only to rebuild the data.
//
// Each season becomes src/data/hourly/<id>.bin, raw DEFLATE of four columns, one value per hour from
// March 31 00:00 GMT to October 2 23:00 GMT, little-endian:
//   temperature (int16, 0.1 °C), humidity (uint8, %), wind (uint16, 0.1 km/h), rain (uint16, 0.1 mm)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'

const root = new URL('..', import.meta.url)
const real = JSON.parse(readFileSync(new URL('src/data/seasons/real.json', root), 'utf8'))
const out = new URL('src/data/hourly/', root)
const HOURS = 186 * 24
/**
 * Open-Meteo adjusts temperature to the ground height it finds at the coordinates. real.json holds
 * coordinates rounded to 2 decimals, which moves two seasons to a slightly different height. These
 * heights (m) give back the noon values in real.json exactly; compare.test.ts checks that they do.
 */
const HEIGHT = { on2026: 365, ykn2023: 232 }
mkdirSync(out, { recursive: true })

for (const [id, s] of Object.entries(real)) {
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${s.lat}&longitude=${s.lon}` +
    `&start_date=${s.year}-03-31&end_date=${s.year}-10-02` +
    '&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&timezone=GMT' +
    (HEIGHT[id] ? `&elevation=${HEIGHT[id]}` : '')
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`)
  const h = (await r.json()).hourly
  const columns = [
    [h.temperature_2m, Int16Array, 10],
    [h.relative_humidity_2m, Uint8Array, 1],
    [h.wind_speed_10m, Uint16Array, 10],
    [h.precipitation, Uint16Array, 10],
  ].map(([values, Type, scale]) => {
    if (values.length !== HOURS || values.some((v) => v == null))
      throw new Error(`${id}: expected ${HOURS} hours with no gaps`)
    const packed = Type.from(values, (v) => Math.round(v * scale))
    values.forEach((v, i) => {
      if (Math.abs(packed[i] / scale - v) > 1e-6) throw new Error(`${id}: ${v} does not fit`)
    })
    return Buffer.from(packed.buffer)
  })
  const bin = deflateRawSync(Buffer.concat(columns), { level: 9 })
  writeFileSync(new URL(`${id}.bin`, out), bin)
  console.log(`${id}: ${HOURS} hours, ${bin.length} bytes`)
}
