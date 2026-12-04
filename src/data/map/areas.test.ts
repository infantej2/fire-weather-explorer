// @vitest-environment node
// Issue #10: the fire areas behind Fire map match the legacy page value for value.
// The fixture comes from the legacy `fmap` set-up itself (npm run reference:map).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import ref from './__fixtures__/areas.json'
import {
  areaStats,
  biggestFires,
  buildFireAreas,
  MAP_DAYS,
  project,
  reportedFires,
  type FireAreas,
} from './areas.ts'
import { loadFwiGrid, loadHotspots, loadReportedFires } from './index.ts'
import { dangerStats, gridClass } from './danger.ts'

const readAsset = async (url: string) =>
  new Uint8Array(fs.readFileSync(path.join(process.cwd(), url.replace(/^\//, '').split('?')[0]!)))

const digest = (a: ArrayBufferView) =>
  crypto
    .createHash('sha256')
    .update(Buffer.from(a.buffer, a.byteOffset, a.byteLength))
    .digest('hex')
const jdigest = (v: unknown) => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex')

let built: FireAreas | null = null
async function areas(): Promise<FireAreas> {
  if (!built) {
    const fires = reportedFires(await loadReportedFires())
    built = buildFireAreas(await loadHotspots(readAsset), fires)
  }
  return built
}

describe('fire areas match legacy', () => {
  it('daily totals: newly seen, running total and areas with heat', async () => {
    const a = await areas()
    expect(a.N).toBe(ref.N)
    expect(a.nc).toBe(ref.nc)
    expect(a.newKm).toEqual(ref.newKm)
    expect(a.cumKm).toEqual(ref.cumKm)
    expect(a.activeN).toEqual(ref.activeN)
  })

  it('every block, area, pulse and reported-fire match, byte for byte', async () => {
    const a = await areas()
    const got = {
      X: digest(a.X),
      Yc: digest(a.Yc),
      F1: digest(a.F1),
      L1: digest(a.L1),
      CI: digest(a.CI),
      FL: digest(a.FL),
      RT: digest(a.RT),
      RX: digest(a.RX),
      RY: digest(a.RY),
      SZ: digest(a.SZ),
      CF: digest(a.CF),
      CL: digest(a.CL),
      CC: digest(a.CC),
      REP: digest(a.REP),
      BB: digest(a.BB),
      pulses: jdigest(a.pulses.map((day) => day.map((p) => [p.c, p.R, p.n, p.x, p.y]))),
      starts: jdigest(a.starts),
      cellAt: jdigest([...a.cellAt]),
    }
    expect(got).toEqual(ref.digests)
  })

  it('counts each real block once and never a filled hole', async () => {
    const a = await areas()
    const real = a.N - a.FL.reduce((s, v) => s + v, 0)
    expect(a.cumKm[MAP_DAYS - 1]).toBe(real)
    let sum = 0
    for (let c = 0; c < a.nc; c++) sum += areaStats(a, c, MAP_DAYS - 1).all
    expect(sum).toBe(real)
  })

  it('area stats on a day', async () => {
    const a = await areas()
    // the biggest area by blocks, on the day it was first seen and at the end of the season
    let c = 0
    for (let k = 1; k < a.nc; k++) if (a.SZ[k]! > a.SZ[c]!) c = k
    const first = areaStats(a, c, a.CF[c]!)
    expect(first.tot).toBeGreaterThan(0)
    expect(first.tot).toBeLessThanOrEqual(first.all)
    const end = areaStats(a, c, MAP_DAYS - 1)
    expect(end.tot).toBe(end.all)
  })
})

describe('danger statistics match legacy', () => {
  it("each day's share of the map by class, and new fire area by class", async () => {
    const a = await areas()
    const s = dangerStats(await loadFwiGrid(readAsset), a)
    expect(s.share).toEqual(ref.dgShare)
    expect(s.fresh).toEqual(ref.dgNew)
    // every newly seen km² is counted once, in some class
    s.fresh.forEach((f, d) => expect(f.reduce((x, y) => x + y, 0)).toBe(a.newKm[d]))
  })

  it('classes follow the FWI bands', () => {
    expect([0, 4, 5, 9, 10, 19, 20, 29, 30, 254, 255].map(gridClass)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3, 4, 4, -1,
    ])
  })
})

describe('reported fires', () => {
  it('project to the legacy map and sort by size', async () => {
    const fires = reportedFires(await loadReportedFires())
    expect(fires).toHaveLength(593)
    const [x, y] = project(-91.866667, 63.390675)
    expect(Math.abs(x)).toBeLessThan(1e-9)
    expect(Math.abs(y)).toBeLessThan(1e-9)
    const top = biggestFires(fires)
    expect(top).toHaveLength(12)
    for (let i = 1; i < top.length; i++) expect(top[i]!.ha).toBeLessThanOrEqual(top[i - 1]!.ha)
    expect(fires.filter((f) => !f.known).every((f) => f.d === null)).toBe(true)
  })
})
