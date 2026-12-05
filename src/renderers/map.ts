// Fire map and Danger vs fires: Canada in pixel blocks, the 2026 satellite fire areas growing day
// by day, with pulses, flames, smoke, lightning starts and, close up, a pixel forest; in Danger vs
// fires, the day's Fire Weather Index map under the fires instead. Zoom, pan, pinch and picking.
// A faithful port of the legacy `fmap` module's view, drawing passes and pointer handling
// (legacy/index.html, EN copy lines 5336–5731), so screenshots can be compared frame for frame.
// The app loads this module on demand, with the map data.
import { CANADA, MAP_DAYS, type FireAreas, type ReportedFire } from '../data/map/areas.ts'
import { gridClass } from '../data/map/danger.ts'
import { fwiAt, fwiCell } from '../data/map/decode.ts'
import type { BaseMap, FwiGrid } from '../data/map/types.ts'
import { cssVar, hex, mix, pack, type RGB } from './color.ts'

const ND = MAP_DAYS

/** Playback and look options from the Map and Danger vs fires tabs. */
export interface MapOptions {
  pulse: boolean
  bob: boolean
  flames: boolean
  /** Danger vs fires: fires on top of the danger map */
  fires: boolean
  /** Danger vs fires: faded danger colours, bigger hotspots */
  spot: boolean
}

/** A fire area under the pointer and its numbers on the day. */
export interface MapAreaHover {
  c: number
  /** km² seen so far and with heat on the day */
  tot: number
  now: number
  /** First and last day the area had heat */
  first: number
  last: number
  fire: ReportedFire | null
}

/** What the pointer is over on the day: the FWI there (Danger vs fires) and a fire area. */
export interface MapHover {
  day: number
  /** True in Danger vs fires */
  danger: boolean
  /** FWI under the pointer, when the danger map rates that place */
  fwi: number | null
  area: MapAreaHover | null
}

/** A fire area picked with a click: its numbers at that moment (the card does not change after). */
export interface MapAreaPick {
  c: number
  day: number
  tot: number
  now: number
  all: number
  first: number
  last: number
  fire: ReportedFire | null
  /** Zoomed out far enough to offer "Zoom in here" */
  canZoom: boolean
}

export interface MapHost {
  /** The map's day (fractional while playing), owned by the app's store */
  getDay: () => number
  setDay: (d: number) => void
  isPlaying: () => boolean
  setPlaying: (on: boolean) => void
  /** Playback speed, days per second */
  speed: () => number
  opt: () => MapOptions
  /** True while the map view is hidden: the loop stops until `start` */
  isHidden: () => boolean
  /** True in Danger vs fires */
  isDanger: () => boolean
  /** The daily FWI grid, once loaded */
  grid: () => FwiGrid | null
  /** prefers-reduced-motion */
  reduce: boolean
  /** Mouse hover over a fire area or a rated place (null: nothing to show), at a client position */
  hover: (h: MapHover | null, x: number, y: number) => void
  /** A click picked a fire area, or empty ground (null) */
  pick: (p: MapAreaPick | null) => void
  /** The scale bar: its width in px, its length and the block size in km */
  scale: (width: number, km: number, block: number) => void
  /** Text drawn on the canvas next to a lightning strike */
  lightningLabel: () => string
}

export interface MapElements {
  view: HTMLElement
  base: HTMLCanvasElement
  fx: HTMLCanvasElement
  foot: HTMLElement
}

export interface MapData {
  areas: FireAreas
  fires: ReportedFire[]
  basemap: BaseMap
}

export interface MapRenderer {
  /** Sizes the canvases and starts the animation (again, after the view was hidden). */
  start: () => void
  dispose: () => void
  zoomIn: () => void
  zoomOut: () => void
  fit: () => void
  /** Shows a reported fire picked from the list: marks it and flies to its fire area (or to it). */
  showFire: (f: ReportedFire) => void
  /** Flies to a fire area, as the card's "Zoom in here" does */
  flyToArea: (c: number) => void
  /** The card was closed: no marker, no outline */
  clearPick: () => void
}

interface Pal {
  sea: RGB
  other: RGB
  lake: RGB
  landA: RGB
  edge: RGB
  dark: boolean
  char: RGB
  cool: Uint32Array
  /** Danger class colours, plain and faded for the spotlight, and the colour of places with no rating */
  dg: RGB[]
  dgF: RGB[]
  nr: RGB
  /** Packed danger colour for each FWI byte value, plain and faded */
  lut: [Uint32Array, Uint32Array]
}

interface Strike {
  c: number
  t0: number
  k: number
}

const hash = (i: number, j: number): number => {
  let h = (i * 374761393 + j * 668265263) >>> 0
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0
  return (h & 1023) / 1023
}
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

// a colour ramp from a to b in 33 packed steps, so per-block colours need no arrays
const steps = (a: RGB, b: RGB) =>
  Uint32Array.from({ length: 33 }, (_, q) => pack(mix(a, b, q / 32)))
const at = (r: Uint32Array, f: number) => r[Math.round(Math.min(1, Math.max(0, f)) * 32)]!
const EMB: RGB = [255, 226, 120]
const HOT: RGB = [255, 140, 40]
const RED: RGB = [200, 52, 30]
const NEW = steps(EMB, HOT)
const LIVE = steps(RED, HOT)
// on the danger map: new fire white, burning dark red, burned out grey (spotlight) or dimmed
const DGLIVE = steps([34, 20, 16], [120, 36, 24])
const DGNEW = pack([255, 255, 250])
const DGOLD = pack([150, 142, 136])

/** Pulses and strikes run in real seconds, so they stay slow whatever the playback speed. */
const PDUR = 1.8
const SDUR = 2.8
// blocks are 2 px when zoomed out and never go below 1 km (the data's detail); past that they get bigger on screen so neighbours still touch
const KZMIN = 1 / 48
const TREE: RGB[] = [
  [38, 92, 50],
  [50, 108, 58],
  [30, 78, 44],
  [62, 120, 64],
]
const FC = ['rgb(255,236,150)', 'rgb(255,176,50)', 'rgb(246,104,30)', 'rgb(200,46,24)']

// map outlines as Path2D in km
function ring(p: Path2D, r: number[]) {
  let x = 0
  let y = 0
  for (let i = 0; i < r.length; i += 2) {
    x += r[i]!
    y += r[i + 1]!
    if (i) p.lineTo(x, y)
    else p.moveTo(x, y)
  }
  p.closePath()
}

export function createMap(el: MapElements, data: MapData, host: MapHost): MapRenderer {
  const { view, base, fx, foot } = el
  const A = data.areas
  const { N, X, Yc, F1, L1, CI, FL, RT, RX, RY, SZ, CF, CL, REP, pulses, cellAt, starts, BB } = A
  const nc = A.nc
  const reduce = host.reduce
  const bctx = base.getContext('2d')!
  const fctx = fx.getContext('2d')!
  const land = document.createElement('canvas')
  const lctx = land.getContext('2d', { willReadFrequently: true })!

  const provPaths = data.basemap.prov.map((rs) => {
    const p = new Path2D()
    rs.forEach((r) => ring(p, r))
    return p
  })
  const otherPath = new Path2D()
  data.basemap.other.forEach((r) => ring(otherPath, r))
  const lakePath = new Path2D()
  data.basemap.lakes.forEach((r) => ring(lakePath, r))

  let landIdx: Uint8Array = new Uint8Array(0)
  let cntA: Uint16Array = new Uint16Array(0)
  let pal: Pal | null = null
  let B = 4
  let vw = 0
  let vh = 0
  let dpr = 1
  let bw = 0
  let bh = 0
  let img: ImageData | null = null
  let landPix: Uint32Array = new Uint32Array(0)
  let prio: Uint8Array = new Uint8Array(0)
  let landKey = ''
  // view centre (km), km per block, km per screen px
  let cx = 150
  let cy = 50
  let s = 20
  let kz = 5
  let kzFit = 5
  let B0 = 2
  let raf = 0
  let last = 0
  let sel: { x: number; y: number } | null = null
  let lastTd = -1
  let selComp = -1
  let hovComp = -1
  let selMask: Uint8Array | null = null
  const events = new Map<number, number>()
  let strikes: Strike[] = []
  let running = false

  const day = () => host.getDay()

  function palette() {
    const th = document.documentElement.dataset.theme
    const dark =
      (matchMedia('(prefers-color-scheme: dark)').matches && th !== 'light') || th === 'dark'
    const char: RGB = dark ? [70, 40, 36] : [64, 40, 34]
    const landA = hex(cssVar('--map-land'))
    const dg = [1, 2, 3, 4, 5].map((n) => mix(hex(cssVar('--c' + n)), landA, 0.2))
    const dgF = dg.map((c) => mix(mix(c, landA, 0.55), [236, 234, 228], dark ? 0 : 0.25))
    const nr = mix(landA, [128, 128, 128], 0.5)
    // packed danger colour for each FWI byte value, plain and faded (spotlight)
    const lut = [dg, dgF].map((cs) =>
      Uint32Array.from({ length: 256 }, (_, v) => {
        const c = gridClass(v)
        return pack(c < 0 ? nr : cs[c]!)
      }),
    ) as [Uint32Array, Uint32Array]
    pal = {
      sea: hex(cssVar('--map-sea')),
      other: hex(cssVar('--map-other')),
      lake: hex(cssVar('--map-lake')),
      landA,
      edge: hex(cssVar('--map-edge')),
      dark,
      char,
      cool: steps(RED, char),
      dg,
      dgF,
      nr,
      lut,
    }
    landKey = ''
  }

  /* view */
  function size() {
    const r = view.getBoundingClientRect()
    if (!r.width) return
    dpr = Math.min(2, window.devicePixelRatio || 1)
    const fh = foot.getBoundingClientRect().height
    view.style.setProperty('--mapfoot', fh + 'px')
    vw = r.width
    vh = r.height - fh
    B0 = 2
    fx.width = Math.round(vw * dpr)
    fx.height = Math.round(vh * dpr)
    fx.style.width = vw + 'px'
    fx.style.height = vh + 'px'
    const fit = Math.max((CANADA.x1 - CANADA.x0) / vw, (CANADA.y1 - CANADA.y0) / vh) * 1.04
    const wasFit = Math.abs(kz - kzFit) < 1e-9
    kzFit = fit
    if (wasFit) {
      kz = kzFit
      cx = (CANADA.x0 + CANADA.x1) / 2
      cy = (CANADA.y0 + CANADA.y1) / 2
    }
    bw = 0
    geom()
  }
  function geom() {
    s = Math.max(1, kz * B0)
    const nB = s > 1 ? B0 : Math.max(B0, Math.round(1 / kz))
    const nw = Math.ceil(vw / nB) + 2
    const nh = Math.ceil(vh / nB) + 2
    if (nB === B && nw === bw && nh === bh) return
    B = nB
    bw = nw
    bh = nh
    base.width = bw
    base.height = bh
    land.width = bw
    land.height = bh
    img = bctx.createImageData(bw, bh)
    prio = new Uint8Array(bw * bh)
    cntA = new Uint16Array(bw * bh)
    landKey = ''
  }
  // the block grid is anchored to the world so blocks don't crawl while panning
  function origin() {
    const wx = cx - (vw / 2 / B) * s
    const wy = cy - (vh / 2 / B) * s
    const gx = Math.floor(wx / s)
    const gy = Math.floor(wy / s)
    return { gx, gy, ox: ((gx * s - wx) / s) * B, oy: ((gy * s - wy) / s) * B }
  }
  type Origin = ReturnType<typeof origin>

  function drawLand(o: Origin) {
    const p = pal!
    const key = [o.gx, o.gy, s, B, bw, bh, p.dark].join(',')
    if (key === landKey) return
    landKey = key
    const c = lctx
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, bw, bh)
    c.setTransform(1 / s, 0, 0, 1 / s, -o.gx, -o.gy)
    c.fillStyle = 'rgb(224,0,0)'
    c.fill(otherPath)
    provPaths.forEach((pp, k) => {
      c.fillStyle = 'rgb(' + (k + 1) * 16 + ',0,0)'
      c.fill(pp)
    })
    c.fillStyle = 'rgb(240,0,0)'
    c.fill(lakePath)
    const d = c.getImageData(0, 0, bw, bh).data
    const idx = new Uint8Array(bw * bh)
    for (let i = 0; i < bw * bh; i++) idx[i] = d[i * 4 + 3]! < 128 ? 0 : Math.round(d[i * 4]! / 16)
    landIdx = idx
    landPix = new Uint32Array(bw * bh)
    const sea = pack(p.sea)
    const oth = pack(p.other)
    const lak = pack(p.lake)
    const edg = pack(p.edge)
    for (let j = 0; j < bh; j++)
      for (let i = 0; i < bw; i++) {
        const k = j * bw + i
        const v = idx[k]!
        let col: number
        if (v === 0) col = sea
        else if (v === 14) col = oth
        else if (v === 15) col = lak
        else {
          const l = i > 0 ? idx[k - 1]! : v
          const u = j > 0 ? idx[k - bw]! : v
          if ((l !== v && l > 0 && l < 14) || (u !== v && u > 0 && u < 14)) col = edg
          else {
            const h = hash(i + o.gx, j + o.gy)
            col = pack(mix(p.landA, p.edge, (v % 3) * 0.06 + (h < 0.18 ? 0.06 : 0)))
          }
        }
        landPix[k] = col
      }
  }

  // which FWI cell each land block reads (province borders keep their line), for the view drawn by
  // drawLand; legacy builds it in drawLand, here it waits for the grid, which loads after the map
  let dgIdx: Int32Array = new Int32Array(0)
  let dgIdxKey = ''
  function dangerIndex(g: FwiGrid) {
    if (dgIdxKey === landKey) return
    dgIdxKey = landKey
    const o = origin()
    const edg = pack(pal!.edge)
    dgIdx = new Int32Array(bw * bh).fill(-1)
    for (let j = 0; j < bh; j++)
      for (let i = 0; i < bw; i++) {
        const k = j * bw + i
        const v = landIdx[k]!
        if (v < 1 || v > 13 || landPix[k] === edg) continue
        dgIdx[k] = fwiCell(g.meta, (i + o.gx + 0.5) * s, (j + o.gy + 0.5) * s)
      }
  }

  // per frame: blocks with heat today (hotK), and on the fire map how many each fire area has (hotN, for the smoke)
  let scaleKey = ''
  let dgKey = ''
  let basePx: Uint32Array = new Uint32Array(0)
  let hotK: number[] = []
  let hotC: number[] = []
  const hotN = new Uint32Array(nc)
  const evA = new Float64Array(ND)
  // the day's danger colours under the fires: each land block takes its FWI cell's class colour;
  // while playing, blocks whose class changes the next day blend into it in 6 steps
  function danger(g: FwiGrid, t: number, sp: boolean) {
    const p = pal!
    dangerIndex(g)
    const FNC = g.meta.nx * g.meta.ny
    const FWV = g.values
    const d0 = Math.min(ND - 1, Math.floor(t))
    const d1 = Math.min(ND - 1, d0 + 1)
    const fr = host.isPlaying() ? Math.round(((t - d0) * 1.6 - 0.6) * 6) / 6 : 0
    const key = d0 + '|' + fr + '|' + sp + '|' + landKey
    if (basePx.length !== landPix.length) {
      basePx = new Uint32Array(landPix.length)
      dgKey = ''
    }
    if (key === dgKey) return
    dgKey = key
    const lut = p.lut[sp ? 1 : 0]
    const cs = sp ? p.dgF : p.dg
    const col = (c: number) => (c < 0 ? p.nr : cs[c]!)
    const o0 = d0 * FNC
    const o1 = d1 * FNC
    basePx.set(landPix)
    for (let k = 0; k < basePx.length; k++) {
      const gi = dgIdx[k]!
      if (gi < 0) continue
      const v = FWV[o0 + gi]!
      if (fr > 0) {
        const a = gridClass(v)
        const b = gridClass(FWV[o1 + gi]!)
        if (a !== b) {
          basePx[k] = pack(mix(col(a), col(b), fr))
          continue
        }
      }
      basePx[k] = lut[v]!
    }
  }

  function drawBase(now: number) {
    geom()
    const o = origin()
    hotK = []
    drawLand(o)
    for (const c of hotC) hotN[c] = 0
    hotC = []
    evA.fill(-1)
    for (const [d, t0] of events) evA[d] = t0
    const im = img!
    const px = new Uint32Array(im.data.buffer)
    prio.fill(0)
    cntA.fill(0)
    if (!selMask || selMask.length !== prio.length) selMask = new Uint8Array(prio.length)
    else selMask.fill(0)
    const sm = selMask
    const t = day()
    const td = Math.floor(t)
    const opt = host.opt()
    const g = host.isDanger() ? host.grid() : null
    const DG = !!g
    if (g) {
      // the danger colours only change with the day, the blend into the next day (in 6 steps), the spotlight and the view
      danger(g, t, opt.spot)
      px.set(basePx)
    } else px.set(landPix)
    const L0 = DG ? basePx : landPix
    const SH = 0.66
    const dim = (v: number) =>
      ((255 << 24) |
        ((((v >> 16) & 255) * SH) << 16) |
        ((((v >> 8) & 255) * SH) << 8) |
        ((v & 255) * SH)) >>>
      0
    const tk: number[] = [] // blocks with any fire on them
    const is = 1 / s
    const cool = pal!.cool
    const spot = opt.spot
    // on the danger map the fires can be switched off
    const nf = DG && !opt.fires ? 0 : N
    for (let i = 0; i < nf; i++) {
      const f = F1[i]!
      if (f > td) break
      const ev = evA[f]!
      let nw: number
      if (ev >= 0) {
        const ph = (now - ev) / PDUR
        const fr = (RT[i]! - f) / 0.85
        if (ph < fr) continue
        nw = Math.min(1, (ph - fr) * 1.2)
      } else nw = Math.min(1, t - f)
      const bx = Math.floor((X[i]! + 0.5) * is) - o.gx
      const by = Math.floor((Yc[i]! + 0.5) * is) - o.gy
      if (bx < 0 || by < 0 || bx >= bw || by >= bh) continue
      const k = by * bw + bx
      const q = f === td || nw < 1 ? 3 : L1[i]! >= td ? 2 : 1
      const n0 = cntA[k]!
      if (!n0) tk.push(k)
      if (n0 < 65535) cntA[k] = n0 + 1
      if (CI[i] === selComp) sm[k] = sm[k]! | 1
      else if (CI[i] === hovComp) sm[k] = sm[k]! | 2
      if (q >= 2 && !DG) {
        const c = CI[i]!
        if (!hotN[c]) hotC.push(c)
        hotN[c] = hotN[c]! + 1
      }
      if (q < prio[k]!) continue
      if (q >= 2 && prio[k]! < 2) hotK.push(k)
      prio[k] = q
      // newest blocks glow, live ones flicker, burned-out ones cool to char
      // (on the danger map: white, dark red, grey or dimmed)
      const fl = 0.5 + 0.5 * Math.sin(now * 5 + i * 0.37)
      px[k] = DG
        ? q === 3
          ? DGNEW
          : q === 2
            ? at(DGLIVE, 0.6 * fl)
            : spot
              ? DGOLD
              : dim(L0[k]!)
        : q === 3
          ? at(NEW, f === td ? Math.min(nw, 0.75) : nw)
          : q === 2
            ? at(LIVE, 0.5 * fl)
            : at(cool, (t - L1[i]! - 1) / 8)
    }
    // spotlight, zoomed out: each block with heat today also paints its eight neighbours, so single hotspots stay easy to find
    if (DG && spot && s > 1.5) {
      const n = hotK.length
      const HP = hotK.map((k) => prio[k]!)
      const HC = hotK.map((k) => px[k]!)
      for (let m = 0; m < n; m++) {
        const k = hotK[m]!
        const q = HP[m]!
        const i = k % bw
        const j = (k / bw) | 0
        for (let dj = -1; dj <= 1; dj++)
          for (let di = -1; di <= 1; di++) {
            const ii = i + di
            const jj = j + dj
            if (ii < 0 || jj < 0 || ii >= bw || jj >= bh) continue
            const r = jj * bw + ii
            if (prio[r]! >= q) continue
            if (prio[r]! < 2) hotK.push(r)
            prio[r] = q
            px[r] = HC[m]!
          }
      }
    }
    // zoomed out, a block is shaded by how much of its ground has been seen burning, so a few
    // hotspots don't paint a whole 30 km block (fires with heat today stay easy to see)
    else if (s > 1.5) {
      const ar = s * s
      for (const k of tk) {
        const n = cntA[k]!
        const p = prio[k]!
        const f = Math.min(1, n / ar)
        const a =
          p === 3 ? Math.max(0.8, f) : p === 2 ? Math.max(0.6, f) : Math.max(0.3, Math.sqrt(f))
        const v = px[k]!
        const L = L0[k]!
        const r = (L & 255) + ((v & 255) - (L & 255)) * a
        const g = ((L >> 8) & 255) + (((v >> 8) & 255) - ((L >> 8) & 255)) * a
        const b = ((L >> 16) & 255) + (((v >> 16) & 255) - ((L >> 16) & 255)) * a
        px[k] = ((255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0
      }
    }
    bctx.putImageData(im, 0, 0)
    base.style.cssText =
      'position:absolute;left:' +
      o.ox +
      'px;top:' +
      o.oy +
      'px;width:' +
      bw * B +
      'px;height:' +
      bh * B +
      'px'
    return o
  }

  /* lifted blocks: a pulse rings out from where each fire was first seen, on every day it grows */
  function lifts(o: Origin, now: number) {
    const opt = host.opt()
    const Lm = new Map<number, number>()
    const add = (k: number, v: number) => {
      if (prio[k]! >= 2 && v > 0.08 && v > (Lm.get(k) || 0)) Lm.set(k, v)
    }
    if (opt.pulse) {
      const td = Math.floor(day())
      for (const [d, t0] of events) {
        if (d > td) continue
        const ph = (now - t0) / PDUR
        if (ph > 1.5 || ph < 0) continue
        for (const q of pulses[d]!) {
          const rx = q.x / s - o.gx
          const ry = q.y / s - o.gy
          const R = q.R / s
          const r = Math.min(ph, 1.15) * R
          const wb = Math.max(0.9, 0.14 * R)
          const fade = ph < 1 ? 1 : Math.max(0, 1 - (ph - 1) / 0.5)
          if (rx < -R - 4 || ry < -R - 4 || rx > bw + R + 4 || ry > bh + R + 4) continue
          const Am = Math.min(1.6, 0.35 + 0.22 * Math.log2(1 + q.n)) * fade
          if (R < 1.2) {
            const k = Math.floor(ry) * bw + Math.floor(rx)
            if (rx >= 0 && ry >= 0 && rx < bw && ry < bh)
              add(k, Am * Math.sin(Math.PI * Math.min(1, ph)))
            continue
          }
          const x0 = Math.max(0, Math.floor(rx - r - wb * 2))
          const x1 = Math.min(bw - 1, Math.ceil(rx + r + wb * 2))
          const y0 = Math.max(0, Math.floor(ry - r - wb * 2))
          const y1 = Math.min(bh - 1, Math.ceil(ry + r + wb * 2))
          for (let j = y0; j <= y1; j++)
            for (let i = x0; i <= x1; i++) {
              const dd = Math.hypot(i + 0.5 - rx, j + 0.5 - ry)
              const e = (dd - r) / wb
              if (e * e > 5) continue
              add(j * bw + i, Am * Math.exp(-e * e) * (0.5 + 0.5 * hash(i + o.gx, j + o.gy)))
            }
        }
      }
    }
    if (opt.bob)
      for (const k of hotK) {
        const h = hash((k % bw) + o.gx, ((k / bw) | 0) + o.gy)
        add(k, (prio[k] === 3 ? 0.35 : 0.16) * (0.5 + 0.5 * Math.sin(now * 5 + h * 6.3)))
      }
    return Lm
  }

  let glowC: HTMLCanvasElement | null = null
  function glowSprite() {
    if (glowC) return glowC
    glowC = document.createElement('canvas')
    glowC.width = glowC.height = 32
    const g = glowC.getContext('2d')!
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, 'rgba(255,190,90,.9)')
    r.addColorStop(0.35, 'rgba(255,120,40,.45)')
    r.addColorStop(1, 'rgba(255,90,30,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
    return glowC
  }

  type Scr = (x: number, y: number) => [number, number]

  function drawFx(o: Origin, now: number) {
    const opt = host.opt()
    const c = fctx
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, fx.width, fx.height)
    const Bp = B * dpr
    const list = [...lifts(o, now)].sort((a, b) => a[0] - b[0])
    const d = img!.data
    const sz = Math.ceil(Bp)
    const Lm = new Map(list)
    for (const [k, v] of list) {
      const i = k % bw
      const j = (k / bw) | 0
      const x = Math.round((o.ox + i * B) * dpr)
      const y = Math.round((o.oy + j * B) * dpr)
      const lift = Math.max(1, Math.round(v * Math.min(Bp * 1.6, 12 * dpr)))
      const q = k * 4
      const r = d[q]!
      const g = d[q + 1]!
      const b = d[q + 2]!
      const tt = Math.min(0.4, 0.22 * v)
      c.fillStyle = 'rgba(0,0,0,.16)'
      c.fillRect(
        x + Math.round(lift * 0.35),
        y + sz - Math.round(sz * 0.3),
        sz,
        Math.round(sz * 0.3) + 1,
      )
      c.fillStyle = 'rgb(' + ((r * 0.5) | 0) + ',' + ((g * 0.5) | 0) + ',' + ((b * 0.5) | 0) + ')'
      c.fillRect(x, y - lift + sz, sz, lift)
      c.fillStyle =
        'rgb(' +
        ((r + (255 - r) * tt) | 0) +
        ',' +
        ((g + (236 - g) * tt) | 0) +
        ',' +
        ((b + (200 - b) * tt) | 0) +
        ')'
      c.fillRect(x, y - lift, sz, sz)
    }
    const scr: Scr = (x, y) => [
      ((x / s - o.gx) * B + o.ox) * dpr,
      ((y / s - o.gy) * B + o.oy) * dpr,
    ]
    // fire map, zoomed out: burning blocks give off a soft flickering glow so live fires read at a glance
    const fm = !host.isDanger()
    if (s >= 2 && opt.flames && fm) {
      const G2 = glowSprite()
      const gs = Math.round(Bp * 5)
      const h0 = gs / 2 - sz / 2
      const st = Math.max(1, Math.ceil(hotK.length / 700))
      c.globalCompositeOperation = pal!.dark ? 'lighter' : 'source-over'
      for (let n = 0; n < hotK.length; n += st) {
        // busy days: every few blocks
        const k = hotK[n]!
        const p = prio[k]!
        const i = k % bw
        const j = (k / bw) | 0
        const h = hash(i + o.gx, j + o.gy)
        c.globalAlpha =
          (p === 3 ? 0.5 : 0.3) * (reduce ? 1 : 0.75 + 0.25 * Math.sin(now * (4 + h * 3) + h * 20))
        c.drawImage(
          G2,
          Math.round((o.ox + i * B) * dpr - h0),
          Math.round((o.oy + j * B) * dpr - h0),
          gs,
          gs,
        )
      }
      c.globalAlpha = 1
      c.globalCompositeOperation = 'source-over'
    }
    if (opt.flames && B >= 10 && fm) scenery(c, o, now, Lm, Bp, sz)
    if (opt.flames && fm) {
      flames(c, o, now, Lm, Bp, sz)
      smoke(c, now, scr)
    }
    if (fm) ignitions(c, now, scr, Bp)
    if (selComp >= 0 || hovComp >= 0) outline(c, o, now)
    const mark = (x: number, y: number, col: string) => {
      const [X0, Y0] = scr(x, y)
      const r = 9 * dpr
      c.strokeStyle = col
      c.lineWidth = 2 * dpr
      c.strokeRect(Math.round(X0 - r), Math.round(Y0 - r), Math.round(2 * r), Math.round(2 * r))
    }
    if (sel) mark(sel.x, sel.y, '#fff')
    // scale bar (sits in the stats box so it never covers anything)
    const km = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((v) => (v / s) * B >= 50) || 1000
    const bw2 = Math.round((km / s) * B)
    const blk = Math.round(s)
    const key = km + '|' + blk + '|' + bw2
    if (key !== scaleKey) {
      scaleKey = key
      host.scale(bw2, km, blk)
    }
  }

  function outline(c: CanvasRenderingContext2D, o: Origin, now: number) {
    const m = selMask!
    const lw = Math.max(1, Math.round(1.5 * dpr))
    const sz = Math.ceil(B * dpr)
    for (const bit of [2, 1]) {
      c.fillStyle =
        bit === 1
          ? 'rgba(255,255,255,' + (0.75 + 0.25 * Math.sin(now * 4)).toFixed(2) + ')'
          : 'rgba(255,255,255,.45)'
      for (let k = 0; k < m.length; k++) {
        if (!(m[k]! & bit)) continue
        const i = k % bw
        const j = (k / bw) | 0
        const x = Math.round((o.ox + i * B) * dpr)
        const y = Math.round((o.oy + j * B) * dpr)
        if (i === 0 || !(m[k - 1]! & bit)) c.fillRect(x - lw, y - lw, lw, sz + 2 * lw)
        if (i === bw - 1 || !(m[k + 1]! & bit)) c.fillRect(x + sz, y - lw, lw, sz + 2 * lw)
        if (j === 0 || !(m[k - bw]! & bit)) c.fillRect(x - lw, y - lw, sz + 2 * lw, lw)
        if (j === bh - 1 || !(m[k + bw]! & bit)) c.fillRect(x - lw, y + sz, sz + 2 * lw, lw)
      }
    }
  }

  // a fire area's numbers on a given day (cached: the loop runs over every 1 km block)
  const statCache = new Map<number, { now: number; tot: number; all: number }>()
  function compStats(c: number, d: number) {
    const key = c * 1000 + d
    const hit = statCache.get(key)
    if (hit) return hit
    let now = 0
    let tot = 0
    let all = 0
    for (let i = 0; i < N; i++) {
      if (CI[i] !== c || FL[i]) continue
      all++
      if (F1[i]! <= d) {
        tot++
        if (L1[i]! >= d) now++
      }
    }
    const r = { now, tot, all }
    if (statCache.size > 400) statCache.clear()
    statCache.set(key, r)
    return r
  }

  // how much detail to draw: 0 zoomed out, 1 in between, 2 close up
  const tier = () => (s >= 6 ? 0 : B < 10 ? 1 : 2)

  /* close up: a pixel forest. Trees on unburned ground (lit orange near the fire), burning trees,
     charred snags and ash on burned-out ground, a last wisp of smoke as a block cools, glinting water */
  function scenery(
    c: CanvasRenderingContext2D,
    o: Origin,
    now: number,
    Lm: Map<number, number>,
    Bp: number,
    sz: number,
  ) {
    const pu = Math.max(dpr, Math.round(Bp / 12))
    const near = new Uint8Array(prio.length)
    const td = Math.floor(day())
    for (let k = 0; k < prio.length; k++)
      if (prio[k]! >= 2) {
        const i = k % bw
        const j = (k / bw) | 0
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const ii = i + di
            const jj = j + dj
            if (ii < 0 || jj < 0 || ii >= bw || jj >= bh) continue
            const q = jj * bw + ii
            const dd = 3 - Math.max(Math.abs(di), Math.abs(dj))
            if (dd > near[q]!) near[q] = dd
          }
      }
    const cool = new Map<number, number>()
    if (B >= 14) {
      for (let i = 0; i < N; i++) {
        if (F1[i]! > td) break
        if (L1[i]! >= td || td - L1[i]! > 3) continue
        const bx = Math.floor((X[i]! + 0.5) / s) - o.gx
        const by = Math.floor((Yc[i]! + 0.5) / s) - o.gy
        if (bx < 0 || by < 0 || bx >= bw || by >= bh) continue
        cool.set(by * bw + bx, td - L1[i]!)
      }
    }
    for (let k = 0; k < prio.length; k++) {
      const i = k % bw
      const j = (k / bw) | 0
      const li = landIdx[k]!
      const p = prio[k]!
      const h = hash(i + o.gx, j + o.gy)
      const x = Math.round((o.ox + i * B) * dpr)
      const lm = Lm.get(k)
      const lift = lm !== undefined ? Math.max(1, Math.round(lm * Math.min(Bp * 1.6, 12 * dpr))) : 0
      const y = Math.round((o.oy + j * B) * dpr) - lift
      if (x < -sz || y < -sz * 2 || x > fx.width || y > fx.height + sz) continue
      if (li === 0 || li === 15) {
        if (h < 0.3) {
          const f = (now * 0.25 + h * 7) % 1
          c.fillStyle = 'rgba(255,255,255,' + (0.35 * Math.sin(f * Math.PI)).toFixed(2) + ')'
          c.fillRect(
            x + Math.round(f * sz * 0.7),
            y + Math.round(sz * (0.3 + 0.4 * hash(j + o.gy, i + o.gx))),
            Math.round(sz * 0.3),
            pu,
          )
        }
        continue
      }
      const nt = B >= 24 ? 3 : 2
      if (p === 0) {
        if (li === 14) continue
        if (near[k]) {
          c.fillStyle =
            'rgba(255,120,30,' +
            ((0.06 + 0.06 * near[k]!) * (0.8 + 0.2 * Math.sin(now * 6 + h * 9))).toFixed(3) +
            ')'
          c.fillRect(x, y, sz, sz)
        }
        for (let t = 0; t < nt; t++) {
          const ht = hash(i + o.gx + t * 13, j + o.gy + t * 7)
          if (ht < 0.25) continue
          const tx = x + Math.round(sz * (0.15 + 0.7 * hash(i + o.gx + t, j + o.gy - t)))
          const ty = y + Math.round(sz * (0.45 + 0.5 * ht))
          const th = Math.round(sz * (0.45 + 0.35 * ht))
          const col = TREE[(t + Math.floor(h * 4)) % 4]!
          const lit = near[k] ? 0.18 * near[k]! : 0
          const sw = Math.round(Math.sin(now * 1.3 + ht * 9) * pu * 0.6 * (near[k] ? 2 : 1))
          c.fillStyle = 'rgb(70,50,36)'
          c.fillRect(tx - Math.round(pu / 2), ty - pu * 2, pu, pu * 2)
          const rows = Math.max(3, Math.round(th / pu))
          for (let r = 0; r < rows; r++) {
            const w = Math.max(pu, Math.round(th * 0.55 * (1 - r / rows)))
            const cc = mix(col, [255, 150, 60], lit * (r / rows + 0.3))
            c.fillStyle = 'rgb(' + (cc[0] | 0) + ',' + (cc[1] | 0) + ',' + (cc[2] | 0) + ')'
            c.fillRect(
              tx - Math.round(w / 2) + Math.round((sw * r) / rows),
              ty - pu * 2 - (r + 1) * pu,
              w,
              pu,
            )
          }
        }
      } else {
        // snags: dark trunks, glowing at the base while the block burns
        for (let t = 0; t < nt; t++) {
          const ht = hash(i + o.gx + t * 13, j + o.gy + t * 7)
          if (ht < 0.3) continue
          const tx = x + Math.round(sz * (0.15 + 0.7 * hash(i + o.gx + t, j + o.gy - t)))
          const ty = y + Math.round(sz * (0.45 + 0.5 * ht))
          const th = Math.round(sz * (p === 1 ? 0.25 + 0.25 * ht : 0.4 + 0.3 * ht))
          c.fillStyle = p === 1 ? 'rgb(34,26,24)' : 'rgb(52,30,22)'
          c.fillRect(tx - Math.round(pu / 2), ty - th, pu, th)
          if (th > pu * 4) {
            c.fillRect(tx + Math.round(pu / 2), ty - Math.round(th * 0.6), pu, pu)
            c.fillRect(tx - Math.round(pu * 1.5), ty - Math.round(th * 0.8), pu, pu)
          }
          if (p >= 2) {
            c.fillStyle =
              'rgba(255,' + (120 + Math.round(80 * Math.sin(now * 8 + ht * 20))) + ',40,.9)'
            c.fillRect(tx - pu, ty - pu, pu * 2, pu)
          }
        }
        if (p === 1) {
          c.fillStyle = 'rgba(150,145,140,.45)'
          for (let m = 0; m < 4; m++)
            c.fillRect(
              x + Math.round(sz * hash(i + o.gx + m * 3, j + o.gy)),
              y + Math.round(sz * hash(i + o.gx, j + o.gy + m * 5)),
              pu,
              pu,
            )
          const cd = cool.get(k)
          if (cd !== undefined && h < 0.6) {
            const f = (now * 0.35 + h * 5) % 1
            const a = (0.35 * (1 - f) * (1 - cd / 4)).toFixed(2)
            c.fillStyle = 'rgba(170,170,170,' + a + ')'
            for (let m = 0; m < 3; m++)
              c.fillRect(
                x + Math.round(sz / 2 + Math.sin(now * 1.2 + h * 9 + m) * pu * 2),
                y - Math.round((f + m * 0.25) * sz * 1.2),
                pu * 2,
                pu * 2,
              )
          }
        } else {
          for (let m = 0; m < 3; m++) {
            if (Math.sin(now * 9 + h * 30 + m * 2) < 0.2) continue
            c.fillStyle = 'rgba(255,190,70,.85)'
            c.fillRect(
              x + Math.round(sz * hash(i + o.gx + m * 3, j + o.gy + 1)),
              y + Math.round(sz * (0.5 + 0.5 * hash(i + o.gx + 1, j + o.gy + m * 5))),
              pu,
              pu,
            )
          }
        }
      }
    }
  }

  /* pixel flames on burning blocks: taller on new ground, licking up from the active edge */
  function flames(
    c: CanvasRenderingContext2D,
    o: Origin,
    now: number,
    Lm: Map<number, number>,
    Bp: number,
    sz: number,
  ) {
    const tr = tier()
    const T = B >= 14 ? 3 : B >= 8 ? 2 : 1
    const u = Math.max(dpr, Math.round(Bp / (B >= 8 ? 6 : 2)))
    const tall = B >= 8 ? 3.4 : 1
    for (let k = 0; k < prio.length; k++) {
      const p = prio[k]!
      if (p < 2) continue
      const i = k % bw
      const j = (k / bw) | 0
      const h = hash(i + o.gx, j + o.gy)
      const edge = j === 0 || prio[k - bw]! < 2
      if (tr === 0 && (p < 3 || h > 0.5)) continue
      if (!edge && h > (p === 3 ? 0.7 : 0.25)) continue
      const x = Math.round((o.ox + i * B) * dpr)
      const lm = Lm.get(k)
      const lift = lm !== undefined ? Math.max(1, Math.round(lm * Math.min(Bp * 1.6, 12 * dpr))) : 0
      const y = Math.round((o.oy + j * B) * dpr) - lift
      let n = 1
      for (let t = 0; t < T; t++) {
        const ht = hash(i + o.gx + t * 7, j + o.gy)
        const fl = 0.55 + 0.45 * Math.sin(now * (7 + ht * 5) + ht * 40)
        const wt = sz / T
        const cx0 = x + wt * (t + 0.5)
        n = Math.max(1, Math.round((p === 3 ? 3.4 : 2.2) * tall * fl * (0.6 + 0.8 * ht)))
        for (let m = 0; m < n; m++) {
          const w = Math.max(u, Math.round(wt * (1 - m / (n + 0.6))))
          const jit = Math.round(Math.sin(now * 11 + ht * 30 + m * 1.7) * u * 0.6 * (m / n))
          c.fillStyle = FC[Math.min(3, Math.floor((m * 4) / n))]!
          c.fillRect(Math.round(cx0 - w / 2) + jit, y - (m + 1) * u, w, u)
        }
      }
      if (p === 3 && B >= 6) {
        const e = (now * 0.9 + h) % 1
        c.fillStyle = 'rgba(255,220,120,' + (1 - e).toFixed(2) + ')'
        c.fillRect(
          x + Math.round(sz / 2 + Math.sin(now * 3 + h * 9) * u * 2),
          y - n * u - Math.round(e * Bp * 3),
          u,
          u,
        )
      }
    }
  }

  /* smoke: pixel puffs rising from fire areas with a lot of heat today (decoration, not real smoke data) */
  function smoke(c: CanvasRenderingContext2D, now: number, scr: Scr) {
    const list = hotC
      .filter((cc) => hotN[cc]! >= 3)
      .map((cc) => [cc, hotN[cc]!] as const)
      .sort((p, q) => q[1] - p[1])
      .slice(0, tier() === 0 ? 30 : 80)
    for (const [cc, n] of list) {
      const [X0, Y0] = scr(RX[cc]!, RY[cc]!)
      if (X0 < -80 * dpr || Y0 < -10 || X0 > fx.width + 20 || Y0 > fx.height + 120 * dpr) continue
      const big = Math.min(1, Math.log2(n) / 9)
      const sm = (vw < 600 ? 0.6 : 1) * [0.55, 1, 1.5][tier()]!
      const np = 3 + Math.round(big * 4)
      const H = (30 + 90 * big) * dpr * sm
      const u = Math.max(1, Math.round((2 + 3 * big) * dpr * sm))
      for (let m = 0; m < np; m++) {
        const ph = (now * 0.18 + m / np + hash(cc, m) * 0.3) % 1
        const sc = Math.round(u * (1 + 3 * ph))
        const a = 0.32 * (1 - ph) * Math.min(1, ph * 6)
        const x = Math.round(X0 + ph * H * 0.35 + Math.sin(now * 0.8 + m) * u)
        const y = Math.round(Y0 - ph * H)
        c.fillStyle = (pal!.dark ? 'rgba(150,150,150,' : 'rgba(90,90,90,') + a.toFixed(2) + ')'
        c.fillRect(x - sc, y - sc, sc * 2, sc * 2)
      }
    }
  }

  /* how each new fire area starts. Lightning-caused (from the matched reported fire): a storm cloud gathers,
     the bolt flickers down and sparks fly where it hits. Anything else: a small spark. */
  function ignitions(c: CanvasRenderingContext2D, now: number, scr: Scr, Bp: number) {
    const vis: [Strike, number, number, number][] = []
    for (const st of strikes) {
      const tau = now - st.t0
      if (tau < 0) continue
      const [X0, Y0] = scr(RX[st.c]! + 0.5, RY[st.c]! + 0.5)
      if (X0 < -60 || Y0 < -20 || X0 > fx.width + 60 || Y0 > fx.height + 200) continue
      vis.push([st, tau, X0, Y0])
    }
    const tr = tier()
    const big = vis
      .filter((v) => v[0].k === 1)
      .sort((p, q) => SZ[q[0].c]! - SZ[p[0].c]!)
      .slice(0, tr === 0 ? 12 : 6)
    let flash = 0
    for (const v of vis) {
      const [st, tau, X0, Y0] = v
      const u = Math.max(2 * dpr, Math.round(Math.min(Bp, 10 * dpr) / 2))
      if (big.includes(v))
        flash = Math.max(
          flash,
          tr === 0
            ? glint(c, tau, X0, Y0)
            : bolt(
                c,
                st.c,
                tau,
                X0,
                Y0,
                tr === 2 ? u : Math.max(dpr * 2, Math.round(u * 0.7)),
                Bp,
                tr === 2 ? 1.25 : 0.7,
              ),
        )
      else if (tau < 1.2) {
        const ph = tau / 1.2
        const r = Math.round(u * (1 + ph * 3))
        const a = (1 - ph).toFixed(2)
        c.fillStyle = 'rgba(255,230,140,' + a + ')'
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
        ] as const)
          c.fillRect(
            Math.round(X0 + dx * r * (dx && dy ? 0.7 : 1) - u / 2),
            Math.round(Y0 + dy * r * (dx && dy ? 0.7 : 1) - u / 2),
            u,
            u,
          )
      }
    }
    if (flash && tr > 0) {
      c.fillStyle = 'rgba(235,240,255,' + (0.1 * flash).toFixed(3) + ')'
      c.fillRect(0, 0, fx.width, fx.height)
    }
  }
  // zoomed out: a tiny zigzag glint and a spark where it lands
  function glint(c: CanvasRenderingContext2D, tau: number, X0: number, Y0: number) {
    const on = (tau >= 0.3 && tau < 0.42) || (tau >= 0.5 && tau < 0.62)
    const u = dpr
    const L = 16 * dpr
    if (on) {
      c.fillStyle = 'rgba(255,255,240,.95)'
      let x = X0 + 3 * u
      let y = Y0 - L
      for (let m = 0; m < 4; m++) {
        const nx = m === 3 ? X0 : X0 + (m % 2 ? -2 : 2) * u
        const ny = Y0 - L + ((m + 1) * L) / 4
        const n = Math.ceil(Math.hypot(nx - x, ny - y) / u)
        for (let q = 0; q < n; q++)
          c.fillRect(Math.round(x + ((nx - x) * q) / n), Math.round(y + ((ny - y) * q) / n), u, u)
        x = nx
        y = ny
      }
      c.fillStyle = 'rgba(255,255,220,.5)'
      c.fillRect(X0 - 3 * u, Y0 - 3 * u, 6 * u, 6 * u)
    }
    if (tau >= 0.62 && tau < 1.6) {
      const k = (tau - 0.62) / 1
      c.fillStyle = 'rgba(255,200,90,' + (1 - k).toFixed(2) + ')'
      const r = Math.round((1 + k * 4) * u)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        c.fillRect(X0 + dx * r, Y0 + dy * r, u * 2, u * 2)
    }
    return 0
  }
  function bolt(
    c: CanvasRenderingContext2D,
    cc: number,
    tau: number,
    X0: number,
    Y0: number,
    u: number,
    Bp: number,
    sc: number,
  ) {
    const H = Math.round((70 + Math.min(60, Bp * 3)) * dpr * sc)
    const W = Math.round(H * 1.05)
    const cy0 = Y0 - H
    let flash = 0
    // storm cloud
    const ca = tau < 0.7 ? tau / 0.7 : tau < 1.6 ? 1 : Math.max(0, 1 - (tau - 1.6) / 1.2)
    const on =
      (tau >= 0.7 && tau < 0.8) || (tau >= 0.88 && tau < 0.98) || (tau >= 1.05 && tau < 1.3)
    // rain falling from the cloud
    if (ca > 0.3 && tau < 2) {
      const rw = Math.max(dpr, Math.round(u / 2))
      c.fillStyle = 'rgba(170,185,215,' + (0.45 * Math.min(1, ca)).toFixed(2) + ')'
      for (let m = 0; m < 22; m++) {
        const f = (tau * 1.6 + hash(cc, m + 200)) % 1
        const x = X0 + (hash(cc, m + 220) - 0.5) * W * 0.9 - f * u * 3
        const y = cy0 + W * 0.12 + f * (H - W * 0.12)
        c.fillRect(Math.round(x), Math.round(y), rw, u * 2)
      }
    }
    if (ca > 0) {
      for (let m = 0; m < 20; m++) {
        const ox = (hash(cc, m) - 0.5) * W
        const oy = (hash(cc, m + 20) - 0.5) * W * 0.28
        const z = Math.round(u * (2 + 3 * hash(cc, m + 40)) * (0.6 + 0.4 * Math.min(1, ca * 1.4)))
        c.fillStyle = (on ? 'rgba(200,205,235,' : 'rgba(58,62,74,') + (0.85 * ca).toFixed(2) + ')'
        c.fillRect(Math.round(X0 + ox - z), Math.round(cy0 + oy - z), z * 2, z * 2)
        c.fillStyle = (on ? 'rgba(240,242,255,' : 'rgba(96,102,116,') + (0.7 * ca).toFixed(2) + ')'
        c.fillRect(Math.round(X0 + ox - z), Math.round(cy0 + oy - z), z * 2, u)
      }
    }
    // the bolt: a zigzag with a side branch, glow then white core
    if (on) {
      const pts: [number, number][] = [[X0 + (hash(cc, 3) - 0.5) * W * 0.4, cy0 + u * 2]]
      const seg = 8
      for (let m = 1; m <= seg; m++) {
        const f = m / seg
        pts.push([
          m === seg ? X0 : X0 + (hash(cc, m + 60) - 0.5) * W * 0.35 * (1 - f * 0.6),
          cy0 + u * 2 + (Y0 - cy0 - u * 2) * f,
        ])
      }
      const br: [number, number][] = [pts[3]!]
      for (let m = 1; m <= 3; m++) {
        const p0 = br[m - 1]!
        br.push([
          p0[0] + (hash(cc, 90) > 0.5 ? 1 : -1) * u * (1.5 + m * 0.8),
          p0[1] + ((Y0 - cy0) / seg) * 1.1,
        ])
      }
      const line = (P: [number, number][], w: number, col: string) => {
        c.fillStyle = col
        for (let m = 1; m < P.length; m++) {
          const [x0, y0] = P[m - 1]!
          const [x1, y1] = P[m]!
          const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / u))
          for (let q = 0; q < n; q++)
            c.fillRect(
              Math.round(x0 + ((x1 - x0) * q) / n - w / 2),
              Math.round(y0 + ((y1 - y0) * q) / n),
              w,
              u,
            )
        }
      }
      line(pts, u * 3, 'rgba(170,190,255,.55)')
      line(br, u * 2, 'rgba(170,190,255,.4)')
      line(pts, u, '#fff')
      line(br, u, 'rgba(255,255,255,.85)')
      c.fillStyle = 'rgba(255,255,230,.6)'
      c.fillRect(X0 - u * 4, Y0 - u * 3, u * 8, u * 5)
      flash = tau < 0.8 ? 1 : 0.5
    }
    // impact: sparks thrown out where it hit, then a ring of embers
    if (tau >= 1.05 && tau < SDUR) {
      const k = (tau - 1.05) / (SDUR - 1.05)
      for (let m = 0; m < 12; m++) {
        const an = Math.PI * (0.1 + 0.8 * hash(cc, m + 100))
        const v = (18 + 30 * hash(cc, m + 120)) * dpr
        const tt = k * 1.6
        const x = X0 + Math.cos(an) * v * tt * (hash(cc, m + 140) > 0.5 ? 1 : -1)
        const y = Y0 - Math.sin(an) * v * tt + 26 * dpr * tt * tt
        c.fillStyle =
          k < 0.5
            ? 'rgba(255,226,120,' + (1 - k).toFixed(2) + ')'
            : 'rgba(255,140,40,' + (1 - k).toFixed(2) + ')'
        c.fillRect(Math.round(x), Math.round(y), u, u)
      }
      const r = u * (1.5 + k * 7)
      const a = (0.7 * (1 - k)).toFixed(2)
      c.fillStyle = 'rgba(255,170,60,' + a + ')'
      for (let m = 0; m < 16; m++) {
        const an = (m / 16) * Math.PI * 2
        c.fillRect(
          Math.round(X0 + Math.cos(an) * r - u / 2),
          Math.round(Y0 + Math.sin(an) * r * 0.6 - u / 2),
          u,
          u,
        )
      }
      if (B >= 6 && k < 0.8) {
        c.font = Math.round(11 * dpr) + 'px IBM Plex Mono, monospace'
        c.fillStyle = 'rgba(255,255,255,' + (1 - k).toFixed(2) + ')'
        c.fillText(host.lightningLabel(), Math.round(X0 + u * 4), Math.round(Y0 - u * 4))
      }
    }
    return flash
  }

  function frame(t: number) {
    raf = 0
    if (!running || host.isHidden()) return
    const dt = last ? Math.min(100, t - last) : 16
    last = t
    if (host.isPlaying()) {
      let d = day() + (dt / 1000) * host.speed()
      if (d >= ND - 1) {
        d = ND - 1
        host.setPlaying(false)
      }
      host.setDay(d)
    }
    const td = Math.floor(day())
    const now = t / 1000
    if (td !== lastTd) {
      lastTd = td
      events.set(td, now)
      for (const cc of starts[td] || []) strikes.push({ c: cc, t0: now, k: A.CC[cc]! })
    }
    for (const [d, t0] of events) if (now - t0 > PDUR * 1.6) events.delete(d)
    strikes = strikes.filter((st) => now - st.t0 < SDUR)
    if (img) {
      const o = drawBase(t / 1000)
      drawFx(o, t / 1000)
    }
    raf = requestAnimationFrame(frame)
  }

  /* zoom and pan: wheel, pinch, drag, buttons, keys */
  function fitCanada() {
    kz = kzFit
    cx = (CANADA.x0 + CANADA.x1) / 2
    cy = (CANADA.y0 + CANADA.y1) / 2
  }
  function zoomAt(f: number, mx: number, my: number) {
    const wx = cx + ((mx - vw / 2) / B) * s
    const wy = cy + ((my - vh / 2) / B) * s
    kz = clamp(kz * f, KZMIN, kzFit * 1.5)
    geom()
    cx = wx - ((mx - vw / 2) / B) * s
    cy = wy - ((my - vh / 2) / B) * s
  }
  // fit a fire area's whole extent on screen
  // (only the part seen burning so far, so the view lands on the fire as it is on this day)
  function flyToArea(c: number) {
    const q = c * 4
    let x0 = 1e9
    let y0 = 1e9
    let x1 = -1e9
    let y1 = -1e9
    const d = day()
    // aim at the part burning on this day if there is one, otherwise everything seen so far
    const td = Math.floor(d)
    for (const live of [true, false]) {
      for (let i = 0; i < N; i++) {
        if (CI[i] !== c || F1[i]! > d || (live && L1[i]! < td)) continue
        x0 = Math.min(x0, X[i]!)
        y0 = Math.min(y0, Yc[i]!)
        x1 = Math.max(x1, X[i]! + 1)
        y1 = Math.max(y1, Yc[i]! + 1)
      }
      if (x0 <= x1) break
    }
    if (x0 > x1) {
      x0 = BB[q]!
      y0 = BB[q + 1]!
      x1 = BB[q + 2]!
      y1 = BB[q + 3]!
    }
    const w = Math.max(30, x1 - x0)
    const h = Math.max(30, y1 - y0)
    flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.max(1 / 14, Math.max(w / vw, h / vh) * 1.5))
  }
  function flyTo(x: number, y: number, toK: number) {
    toK = clamp(toK, KZMIN, kzFit)
    const k0 = kz
    const x0 = cx
    const y0 = cy
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 700)
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      kz = Math.exp(Math.log(k0) + (Math.log(toK) - Math.log(k0)) * e)
      cx = x0 + (x - x0) * e
      cy = y0 + (y - y0) * e
      if (k < 1 && running) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  // keyboard (chunk 10, not in legacy): arrows pan an eighth of the view, + and - zoom about the
  // centre as the zoom buttons do, 0 fits Canada
  function onKey(e: KeyboardEvent) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ]
    if (step) {
      cx += ((step[0]! * vw) / 8 / B) * s
      cy += ((step[1]! * vh) / 8 / B) * s
    } else if (e.key === '+' || e.key === '=') zoomAt(1 / 1.6, vw / 2, vh / 2)
    else if (e.key === '-' || e.key === '_') zoomAt(1.6, vw / 2, vh / 2)
    else if (e.key === '0') fitCanada()
    else return
    e.preventDefault()
  }

  /* picking: the satellite fire area under the pointer */
  const ptrs = new Map<number, { x: number; y: number }>()
  let moved = 0
  let pinch: { d: number } | null = null
  function pick(e: PointerEvent, click: boolean) {
    if (!img) return
    const r = fx.getBoundingClientRect()
    const mx = e.clientX - r.left
    const my = e.clientY - r.top
    const wx = cx + ((mx - vw / 2) / B) * s
    const wy = cy + ((my - vh / 2) / B) * s
    const t = day()
    let hit = -1
    const rr = Math.max(1, Math.ceil(s * 1.5))
    for (let dy = -rr; dy <= rr && hit < 0; dy++)
      for (let dx = -rr; dx <= rr; dx++) {
        const i = cellAt.get((Math.floor(wx) + dx) * 8192 + Math.floor(wy) + dy)
        if (i !== undefined && RT[i]! <= t) {
          hit = i
          break
        }
      }
    if (!click) {
      fx.style.cursor = hit >= 0 ? 'pointer' : ptrs.size ? 'grabbing' : 'grab'
      if (e.pointerType !== 'mouse' || ptrs.size) {
        hovComp = -1
        host.hover(null, 0, 0)
        return
      }
      const d = Math.floor(t)
      // Danger vs fires: the FWI under the pointer, where the map rates it
      const danger = host.isDanger()
      const g = danger ? host.grid() : null
      const v = g ? fwiAt(g, d, wx, wy) : -1
      const fwi = g && gridClass(v) >= 0 ? v : null
      let area: MapAreaHover | null = null
      if (hit >= 0) {
        const c = CI[hit]!
        const st = compStats(c, d)
        hovComp = c
        area = {
          c,
          tot: st.tot,
          now: st.now,
          first: CF[c]!,
          last: CL[c]!,
          fire: REP[c]! >= 0 ? data.fires[REP[c]!]! : null,
        }
      } else hovComp = -1
      if (area || fwi !== null) host.hover({ day: d, danger, fwi, area }, e.clientX, e.clientY)
      else host.hover(null, 0, 0)
      return
    }
    host.hover(null, 0, 0)
    hovComp = -1
    if (hit >= 0) {
      const c = CI[hit]!
      sel = { x: RX[c]!, y: RY[c]! }
      selComp = c
      const d = Math.floor(t)
      let now = 0
      let tot = 0
      let all = 0
      for (let i = 0; i < N; i++) {
        if (CI[i] !== c || FL[i]) continue
        all++
        if (RT[i]! <= t) {
          tot++
          if (L1[i]! >= d) now++
        }
      }
      host.pick({
        c,
        day: d,
        tot,
        now,
        all,
        first: CF[c]!,
        last: CL[c]!,
        fire: REP[c]! >= 0 ? data.fires[REP[c]!]! : null,
        canZoom: kz > 0.2,
      })
    } else {
      sel = null
      selComp = -1
      host.pick(null)
    }
  }

  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    const r = fx.getBoundingClientRect()
    zoomAt(
      Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015)),
      e.clientX - r.left,
      e.clientY - r.top,
    )
  }
  const onDown = (e: PointerEvent) => {
    fx.setPointerCapture?.(e.pointerId)
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = 0
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()] as [{ x: number; y: number }, { x: number; y: number }]
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }
    }
  }
  const onMove = (e: PointerEvent) => {
    const p = ptrs.get(e.pointerId)
    if (!p) {
      pick(e, false)
      return
    }
    const r = fx.getBoundingClientRect()
    if (ptrs.size === 1) {
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      moved += Math.abs(dx) + Math.abs(dy)
      cx -= (dx / B) * s
      cy -= (dy / B) * s
    }
    p.x = e.clientX
    p.y = e.clientY
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()] as [{ x: number; y: number }, { x: number; y: number }]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      moved += 10
      if (d > 0) {
        zoomAt(pinch.d / d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
        pinch.d = d
      }
    }
  }
  const onUp = (e: PointerEvent) => {
    const was = ptrs.has(e.pointerId)
    ptrs.delete(e.pointerId)
    if (ptrs.size < 2) pinch = null
    if (was && ptrs.size === 0 && moved < 6) pick(e, true)
  }
  const onCancel = (e: PointerEvent) => {
    ptrs.delete(e.pointerId)
    pinch = null
  }
  const onLeave = () => {
    hovComp = -1
    host.hover(null, 0, 0)
  }

  const ro =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (running) size()
        })
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const onTheme = () => {
    if (running) palette()
  }
  const mo = new MutationObserver(onTheme)

  let wired = false
  function wire() {
    if (wired) return
    wired = true
    fx.addEventListener('wheel', onWheel, { passive: false })
    fx.addEventListener('pointerdown', onDown)
    fx.addEventListener('keydown', onKey)
    fx.addEventListener('pointermove', onMove)
    fx.addEventListener('pointerup', onUp)
    fx.addEventListener('pointercancel', onCancel)
    fx.addEventListener('pointerleave', onLeave)
    ro?.observe(view)
    mq.addEventListener('change', onTheme)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  }

  return {
    start: () => {
      wire()
      running = true
      palette()
      size()
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    },
    dispose: () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      fx.removeEventListener('wheel', onWheel)
      fx.removeEventListener('pointerdown', onDown)
      fx.removeEventListener('keydown', onKey)
      fx.removeEventListener('pointermove', onMove)
      fx.removeEventListener('pointerup', onUp)
      fx.removeEventListener('pointercancel', onCancel)
      fx.removeEventListener('pointerleave', onLeave)
      ro?.disconnect()
      mq.removeEventListener('change', onTheme)
      mo.disconnect()
    },
    zoomIn: () => zoomAt(1 / 1.6, vw / 2, vh / 2),
    zoomOut: () => zoomAt(1.6, vw / 2, vh / 2),
    fit: () => fitCanada(),
    showFire: (f) => {
      sel = { x: f.x, y: f.y }
      selComp = -1
      const c = REP.indexOf(f.id)
      if (c >= 0) {
        selComp = c
        flyToArea(c)
      } else flyTo(f.x, f.y, Math.max(1 / 14, (Math.sqrt(f.ha / 100) * 1.6) / Math.min(vw, vh)))
    },
    flyToArea,
    clearPick: () => {
      sel = null
      selComp = -1
    },
  }
}
