// Season mode's forest-floor pixel scene on a 2D canvas.
// A faithful port of the legacy `floor` module (legacy/index.html, EN copy lines 4594–4791):
// same palette, scenery, decorations and fire, frame for frame, so screenshots can be compared.
import { seasonDate, type DayCodes, type DayWeather } from '../engine/index.ts'
import { cssVar, hex, mix, pack, shade, type RGB } from './color.ts'

/** Scene height in pixels; the width follows the canvas's aspect ratio. */
export const FLOOR_H = 120
/** Ground line: sky above, three fuel layers below. */
export const GY = 64
/** Scene rows the three layer labels sit on (legacy `place`). */
export const HUD_ROWS = { litter: 67, duff: 78, deep: 103 } as const

export interface FloorState {
  codes: DayCodes
  day: DayWeather
  year: number
  /** Selected season day */
  sel: number
}

export interface FloorRenderer {
  /** Measures the canvas and starts the animation. */
  start: () => void
  update: (s: FloorState) => void
  dispose: () => void
}

interface Palette {
  skyW: RGB
  skyD: RGB
  soilW: RGB
  soilD: RGB
  leaf: RGB
  leafD: RGB
  water: RGB
  fire: RGB
  fire2: RGB
  ember: RGB
  white: RGB
  smoke: RGB
  bird: RGB
  sun: RGB
  trunk: RGB
  haze: RGB
  char: RGB
  cap: RGB
  smokeD: RGB
}

type Smoothed = {
  fwi: number
  ffmc: number
  dmc: number
  dc: number
  bui: number
  T: number
  H: number
  W: number
  R: number
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
// the busiest loops write packed colours straight into a 32-bit view of the image
const pk = (c: RGB) => pack(c.map((v) => Math.max(0, Math.min(255, Math.round(v)))) as RGB)
const WHITEHOT: RGB = [255, 238, 168]
const DEEP: RGB = [190, 40, 20]
const SPLASH: RGB = [220, 235, 245]
const hs = (i: number) => {
  const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return v - Math.floor(v)
}
// a grazing deer (two frames: head up, head down); b body, d dark, w tail, l legs
const DEER = [
  [
    '..dd......',
    '.bbb......',
    'bbbb......',
    '..bb......',
    '..bbbbbbbw',
    '..bbbbbbb.',
    '..l.l..l.l',
    '..l.l..l.l',
  ],
  [
    '..........',
    '..........',
    '..........',
    '..........',
    '..bbbbbbbw',
    '.bbbbbbbb.',
    'bbl.l..l.l',
    'b.l.l..l.l',
  ],
]
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const dith = (x: number, y: number, f: number) => f * 16 > BAY[(y & 3) * 4 + (x & 3)]!
const ASPEN_BARK: RGB = [214, 210, 196]
const ASPEN_MARK: RGB = [120, 116, 108]

function readPalette(): Palette {
  return {
    skyW: hex(cssVar('--sky-wet')),
    skyD: hex(cssVar('--sky-dry')),
    soilW: hex(cssVar('--soil-wet')),
    soilD: hex(cssVar('--soil-dry')),
    leaf: hex(cssVar('--leaf')),
    leafD: hex(cssVar('--leaf-dark')),
    water: hex(cssVar('--water')),
    fire: [226, 88, 28],
    fire2: [255, 190, 60],
    ember: [255, 96, 40],
    white: [245, 245, 240],
    smoke: [150, 150, 150],
    bird: [44, 44, 48],
    sun: [255, 214, 92],
    trunk: [90, 64, 44],
    haze: [196, 132, 92],
    char: [38, 30, 28],
    cap: [236, 232, 224],
    smokeD: [96, 90, 88],
  }
}

export interface FloorOptions {
  /** True while the scene's view is hidden: frames are skipped */
  isHidden: () => boolean
  /** prefers-reduced-motion: one still frame per change instead of an animation */
  reduce: boolean
}

export function createFloor(cv: HTMLCanvasElement, opts: FloorOptions): FloorRenderer {
  const ctx = cv.getContext('2d')
  const H = FLOOR_H
  const reduce = opts.reduce
  let W = 213
  let img: ImageData | null = null
  let px32: Uint32Array = new Uint32Array(0)
  let pal: Palette = readPalette()
  let raf = 0
  let sm: Smoothed | null = null
  let lastT = 0
  let lastDraw = 0
  let state: FloorState | null = null
  let far = new Int16Array(0)
  let mid = new Int16Array(0)
  let TREES: { fx: number; h: number; sp: number; ph: number }[] = []
  let TUFTS: { x: number; h: number; ph: number }[] = []
  let CRACKS: { li: number; pts: [number, number][]; o: number }[] = []
  let BOLT: [number, number][] = []

  function size() {
    if (!ctx) return
    const r = cv.getBoundingClientRect()
    if (!r.width || !r.height) return
    const nW = Math.max(140, Math.round((H * r.width) / r.height))
    if (nW === W && img) return
    W = nW
    cv.width = W
    cv.height = H
    img = ctx.createImageData(W, H)
    px32 = new Uint32Array(img.data.buffer)
    build()
  }

  // fixed scenery for this width: far hills, a distant tree line, the near trees and grass tufts
  function build() {
    far = new Int16Array(W)
    mid = new Int16Array(W)
    for (let x = 0; x < W; x++) {
      far[x] = Math.round(
        GY -
          13 -
          5 * Math.sin(x * 0.021 + 1.3) -
          3 * Math.sin(x * 0.057 + 0.4) -
          1.5 * Math.sin(x * 0.13),
      )
      const k = x % 5
      const tip = k === 2 ? 4 : k === 1 || k === 3 ? 2 : 0
      mid[x] = Math.round(GY - 5 - 1.5 * Math.sin(x * 0.09) - tip * (0.6 + 0.6 * hs(x * 3.1)))
    }
    TREES = []
    const n = Math.max(7, Math.round(W / 24))
    for (let i = 0; i < n; i++) {
      const fx = (i + 0.15 + hs(i + 7) * 0.7) / n
      TREES.push({
        fx,
        h: Math.round(20 + hs(i * 5.3) * 16),
        sp: hs(i * 9.7) < 0.3 ? 1 : 0,
        ph: hs(i * 2.1) * 6.3,
      })
    }
    TUFTS = []
    for (let x = 1; x < W; x += 2 + Math.floor(hs(x * 1.7) * 3))
      TUFTS.push({ x, h: 1 + Math.floor(hs(x * 4.1) * 3), ph: hs(x) * 6.3 })
    // drying cracks: wander down from the top of the duff and the deep layer; more of each shows as the layer dries
    CRACKS = []
    for (const [li, y0, h] of [
      [1, GY + 7, 14],
      [2, GY + 23, H - GY - 25],
    ] as const) {
      const nc = Math.round(W / (li === 1 ? 16 : 13))
      for (let c = 0; c < nc; c++) {
        let x = Math.floor(hs(c * 5.7 + li * 31) * W)
        let y: number = y0
        const pts: [number, number][] = []
        const len = Math.round(h * (0.45 + hs(c * 2.3 + li) * 0.55))
        for (let k = 0; k < len; k++) {
          pts.push([x, y])
          y++
          const r = hs(c * 17 + k * 3.1 + li * 7)
          if (r < 0.3) x--
          else if (r > 0.7) x++
          if (k > 3 && hs(c * 7 + k * 11 + li) < 0.12)
            pts.push([x + (r < 0.5 ? -1 : 1), y - 1], [x + (r < 0.5 ? -2 : 2), y - 1])
        }
        CRACKS.push({ li, pts, o: hs(c * 3.3 + li * 9) })
      }
    }
    // one jagged bolt from the cloud base to the far hills (storm days only)
    BOLT = []
    let bx = Math.round(W * 0.68)
    let by = 12
    while (by < far[Math.min(W - 1, Math.max(0, bx))]!) {
      BOLT.push([bx, by])
      by++
      if (hs(by * 7.3) < 0.35) bx += hs(by * 3.1) < 0.5 ? -1 : 1
      if (hs(by * 1.9) < 0.08) BOLT.push([bx + 1, by], [bx + 2, by + 1])
    }
  }

  function put(x: number, y: number, c: RGB) {
    x |= 0
    y |= 0
    if (!img || x < 0 || y < 0 || x >= W || y >= H) return
    const i = (y * W + x) * 4
    img.data[i] = c[0]
    img.data[i + 1] = c[1]
    img.data[i + 2] = c[2]
    img.data[i + 3] = 255
  }
  function rect(x: number, y: number, w: number, h: number, c: RGB) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c)
  }
  // spruce: tiered cone, lit from the sun on the right
  function tree(x: number, h: number, sway: number, leaf: RGB) {
    const lt = mix(leaf, [255, 240, 190], 0.18)
    const dk = shade(leaf, 0.62)
    for (let r = 0; r < h; r++) {
      const y = GY - h + r
      const tier = r % 5
      const wd = Math.max(1, Math.round(r * 0.4 - (tier < 1 && r > 4 ? 1 : 0)))
      const off = Math.round(sway * (1 - r / h))
      for (let k = -wd; k <= wd; k++) {
        const c =
          k === wd || (k === wd - 1 && tier > 2) ? lt : k <= -wd + 1 || tier === 0 ? dk : leaf
        put(x + k + off, y, c)
      }
    }
    rect(x, GY - 2, 1, 2, pal.trunk)
  }
  // aspen: pale trunk and a round crown whose colour follows the season
  function aspen(x: number, h: number, sway: number, leaf: RGB) {
    for (let y = GY - h + 4; y < GY; y++) put(x, y, y % 4 ? ASPEN_BARK : ASPEN_MARK)
    const cr = Math.round(h * 0.26)
    const cy = GY - h + cr
    const off = Math.round(sway * 0.8)
    const lt = mix(leaf, [255, 244, 200], 0.22)
    const dk = shade(leaf, 0.7)
    for (let j = -cr; j <= cr; j++)
      for (let i = -cr - 1; i <= cr + 1; i++) {
        if (i * i * 0.8 + j * j > cr * cr) continue
        const n = hs((x + i) * 3.1 + j * 7.7)
        if (n < 0.12) continue
        put(x + i + off, cy + j, i > cr * 0.4 || j < -cr * 0.5 ? lt : n < 0.3 ? dk : leaf)
      }
  }

  function draw(now: number) {
    raf = 0
    if (opts.isHidden() || !state) return
    // pixel art reads the same at 30 frames a second, at half the work
    if (!reduce && now - lastDraw < 28) {
      raf = requestAnimationFrame(draw)
      return
    }
    lastDraw = now
    if (!img) size()
    if (!img || !ctx) return
    const D = img.data
    const t = reduce ? 0 : now / 1000
    const s0 = state.codes
    const w0 = state.day
    // ease from the last day's values to this day's, so the fire grows and dies down instead of jumping
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 1
    lastT = now
    const k = reduce ? 1 : 1 - Math.exp(-dt * 4)
    const tgt: Smoothed = {
      fwi: s0.pre ? 0 : s0.fwi,
      ffmc: s0.ffmc || 85,
      dmc: s0.dmc || 0,
      dc: s0.dc || 0,
      bui: s0.bui || 0,
      T: w0.T,
      H: w0.H,
      W: w0.W,
      R: w0.R,
    }
    if (!sm) sm = { ...tgt }
    for (const q of Object.keys(tgt) as (keyof Smoothed)[]) sm[q] += (tgt[q] - sm[q]) * k
    const s = {
      pre: !!s0.pre && sm.fwi < 0.5,
      fwi: sm.fwi,
      ffmc: sm.ffmc,
      dmc: sm.dmc,
      dc: sm.dc,
      bui: sm.bui,
    }
    const wx = { T: w0.T, H: sm.H, W: sm.W, R: sm.R }
    const fw = s.pre ? 0 : s.fwi
    const heat = clamp(fw / 40)
    const haze = clamp((fw - 12) / 30) * 0.65
    const dry = clamp(1 - wx.H / 100)
    const skyA = mix(mix(pal.skyW, pal.skyD, dry * 0.9), pal.haze, haze)
    const dt0 = seasonDate(state.year, state.sel)
    const mon = dt0.getUTCMonth()
    const dom = dt0.getUTCDate()
    // sky: dithered bands from a deeper top to a pale (or smoky) horizon
    const top = shade(mix(skyA, [84, 134, 192], 0.55 * (1 - haze) * (1 - dry * 0.4)), 0.92)
    const hor = mix(mix(skyA, [255, 248, 232], 0.42), pal.haze, haze * 0.8)
    const SKY = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => pk(mix(top, hor, b / 7)))
    for (let y = 0; y < GY; y++) {
      const q = (y / GY) * 7
      const b = Math.floor(q)
      const f = q - b
      const row = y * W
      for (let x = 0; x < W; x++) px32[row + x] = SKY[dith(x, y, f) ? b + 1 : b]!
    }
    // sun with a dithered halo; it reddens in smoke and dims under rain
    const sr = 3 + Math.round(Math.max(0, wx.T) / 8)
    const sx = W - 26
    const sy = 15
    const sunC = wx.R > 0.5 ? shade(pal.sun, 0.6) : mix(pal.sun, [214, 70, 40], haze * 1.3)
    for (let y = -sr - 5; y <= sr + 5; y++)
      for (let x = -sr - 5; x <= sr + 5; x++) {
        const d = Math.sqrt(x * x + y * y)
        if (d <= sr) put(sx + x, sy + y, sunC)
        else if (d <= sr + 5 && wx.R < 0.5) {
          const g = 1 - (d - sr) / 5
          if (dith(sx + x, sy + y, g * 0.55)) {
            const i = ((sy + y) * W + sx + x) * 4
            put(sx + x, sy + y, mix([D[i]!, D[i + 1]!, D[i + 2]!], sunC, 0.45))
          }
        }
      }
    // clouds: puffy, shaded underneath, drifting with the wind; grey and heavy when it rains
    const nc = clamp(Math.round((wx.H - 40) / 14), 0, 4) + (wx.R > 0.5 ? 2 : 0)
    const cc: RGB = wx.R > 0.5 ? [148, 156, 164] : mix(pal.white, hor, 0.15)
    const ccD = shade(cc, 0.86)
    const ccL = mix(cc, [255, 255, 255], 0.35)
    for (let i = 0; i < nc; i++) {
      const sc = i % 2 ? 0.7 : 1
      const cx = ((i * 61 + t * (2 + wx.W * 0.25) * sc) % (W + 50)) - 25
      const cy = 7 + ((i * 7) % 16)
      for (const [ox, oy, r0] of [
        [0, 0, 4],
        [5, -2, 5],
        [10, 0, 4],
        [5, 1, 5],
        [14, 1, 3],
      ] as const) {
        const r = Math.round(r0 * sc + (wx.R > 0.5 ? 1 : 0))
        for (let j = -r; j <= r; j++)
          for (let kk = -r; kk <= r; kk++)
            if (kk * kk + j * j <= r * r) {
              const x = cx + ox * sc + kk
              const y = cy + oy + j
              put(x, y, j > r * 0.35 ? ccD : j < -r * 0.5 && kk > 0 ? ccL : cc)
            }
      }
    }
    // birds leave the area on high danger days
    if (fw > 15) {
      const nb = 1 + Math.round(clamp((fw - 15) / 20) * 6)
      for (let i = 0; i < nb; i++) {
        const x = ((t * (16 + i * 4) + i * 47) % (W + 30)) - 15
        const y = 8 + ((i * 9) % 28) + Math.round(Math.sin(t * 3 + i) * 2)
        const up = Math.floor(t * 7 + i) & 1
        put(x, y, pal.bird)
        put(x - 1, y - up, pal.bird)
        put(x + 1, y - up, pal.bird)
        put(x - 2, y - up * 2 + 1 - 1, pal.bird)
        put(x + 2, y - up * 2 + 1 - 1, pal.bird)
      }
    }
    // rainbow on showery days with the sun still out, opposite the sun (decoration)
    if (wx.R >= 0.5 && wx.R < 6 && wx.H < 92) {
      const rcx = Math.round(W * 0.3)
      const rcy = GY + 18
      const RB: RGB[] = [
        [214, 64, 52],
        [236, 146, 52],
        [240, 214, 80],
        [98, 170, 84],
        [70, 120, 200],
        [120, 84, 170],
      ]
      for (let y = 0; y < GY; y++)
        for (let x = Math.max(0, rcx - 60); x < Math.min(W, rcx + 60); x++) {
          const d = Math.sqrt((x - rcx) * (x - rcx) + (y - rcy) * (y - rcy))
          const b = Math.floor(54 - d)
          if (b < 0 || b > 5) continue
          const fade = clamp((GY - y) / 30) * 0.42
          if (!dith(x, y, fade * 1.6)) continue
          const i = (y * W + x) * 4
          put(x, y, mix([D[i]!, D[i + 1]!, D[i + 2]!], RB[b]!, 0.5))
        }
    }
    // storm days: a bolt and a flash every few seconds (decoration)
    if (wx.R >= 5 && wx.T >= 18 && !reduce) {
      const cyc = (t * 0.23) % 1
      if (cyc < 0.035) {
        for (let i = 0; i < W * GY * 4; i += 4) {
          D[i] = D[i]! + (255 - D[i]!) * 0.35
          D[i + 1] = D[i + 1]! + (255 - D[i + 1]!) * 0.35
          D[i + 2] = D[i + 2]! + (255 - D[i + 2]!) * 0.3
        }
        BOLT.forEach(([x, y]) => {
          put(x, y, [255, 252, 220])
          put(x + 1, y, [200, 210, 255])
        })
      }
    }
    // far hills and a distant tree line, fading into the haze
    const farC = mix(mix(pal.leafD, hor, 0.62), pal.haze, haze * 0.5)
    const midC = mix(mix(pal.leafD, hor, 0.32), pal.haze, haze * 0.35)
    const fC = pk(farC)
    const fE = pk(mix(farC, hor, 0.25))
    const mC = pk(midC)
    const mD = pk(shade(midC, 0.85))
    for (let x = 0; x < W; x++) {
      for (let y = far[x]!; y < GY; y++) px32[y * W + x] = y === far[x] ? fE : fC
      for (let y = mid[x]!; y < GY; y++) px32[y * W + x] = dith(x, y, 0.12) ? mD : mC
    }
    // rain
    const nd = Math.min(160, Math.round(wx.R * 5))
    const drop = mix(pal.water, SPLASH, 0.3)
    for (let i = 0; i < nd; i++) {
      const sp = 60 + ((i * 13) % 30)
      const y = ((i * 37 + t * sp) % (GY + 6)) - 3
      const x = ((i * 53) % W) - (y * wx.W) / 160
      rect(x, y, 1, 3, drop)
    }
    // leaves follow the calendar (aspens green up in May and turn gold in September) and brown in drought (DC)
    const drought = clamp((s.dc - 350) / 400) * 0.35
    const spr = mix(pal.leaf, [60, 40, 30], drought)
    const asp: RGB =
      mon < 4 || (mon === 4 && dom < 15)
        ? [150, 168, 104]
        : mon === 8
          ? mix([104, 156, 66], [226, 182, 58], clamp(dom / 24))
          : [104, 156, 66]
    const aspC = mix(asp, [150, 120, 70], drought)
    TREES.forEach((tr) => {
      const x = Math.round(tr.fx * W)
      const sw = (Math.sin(t * 2.2 + tr.ph) * wx.W) / 22
      rect(
        x - Math.round(tr.h * 0.3),
        GY,
        Math.round(tr.h * 0.3),
        1,
        shade(mix(pal.soilW, pal.soilD, clamp((s.ffmc - 60) / 36)), 0.7),
      )
      if (tr.sp) aspen(x, tr.h, sw, aspC)
      else tree(x, tr.h, sw, spr)
    })
    // wind streaks
    const ns = Math.round(wx.W / 5)
    const streak = mix(pal.white, hor, 0.3)
    for (let i = 0; i < ns; i++) {
      const y = 8 + ((i * 11) % 48)
      const len = 3 + Math.round(wx.W / 9)
      const x = ((i * 47 + t * (10 + wx.W * 3)) % (W + 30)) - 15
      rect(x, y, len, 1, streak)
    }
    // mist in the hollows on very humid days without rain
    if (wx.H >= 78 && wx.R < 0.5) {
      const m = clamp((wx.H - 78) / 16)
      for (let y = GY - 14; y < GY; y++) {
        const band = Math.sin(y * 0.9)
        for (let x = 0; x < W; x++) {
          const f =
            m *
            0.62 *
            (0.45 + 0.55 * Math.sin(x * 0.045 + t * 0.25 + band * 2)) *
            (1 - (GY - y) / 16)
          if (f > 0 && dith(x, y, f)) {
            const i = (y * W + x) * 4
            put(x, y, mix([D[i]!, D[i + 1]!, D[i + 2]!], [238, 240, 236], 0.55))
          }
        }
      }
    }
    // calm, mild, low-danger summer days: butterflies over the grass; a deer grazes when the danger is low (both decoration)
    if (fw < 8 && wx.T >= 14 && wx.R < 0.5 && wx.W < 22 && mon >= 5 && mon <= 7) {
      for (let i = 0; i < 3; i++) {
        const bx = Math.round(
          W * (0.45 + 0.17 * i) + Math.sin(t * 0.7 + i * 2) * 14 + Math.sin(t * 1.9 + i) * 4,
        )
        const by = Math.round(GY - 5 - Math.abs(Math.sin(t * 1.3 + i * 1.7)) * 9)
        const up = Math.floor(t * 9 + i * 3) & 1
        const c: RGB = i === 1 ? [250, 250, 240] : [236, 140, 48]
        put(bx, by, [60, 44, 36])
        put(bx - 1, by - up, c)
        put(bx + 1, by - up, c)
        if (!up) {
          put(bx - 1, by + 1, c)
          put(bx + 1, by + 1, c)
        }
      }
    }
    if (fw < 6 && wx.R < 2) {
      const dx0 = Math.round(W * 0.6)
      const gz = Math.floor(t / 2.6 + 0.3) % 3 !== 0 ? 1 : 0
      const fr2 = DEER[reduce ? 1 : gz]!
      const dc: RGB = [150, 104, 62]
      const dd: RGB = [92, 62, 40]
      fr2.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const ch = row[i]
          if (ch === '.') continue
          const y = GY - 8 + j
          put(
            dx0 + i,
            y,
            ch === 'w'
              ? Math.floor(t * 1.3) % 5 === 0
                ? [250, 250, 245]
                : [226, 220, 206]
              : ch === 'd' || ch === 'l'
                ? dd
                : j === 4
                  ? mix(dc, [255, 230, 190], 0.15)
                  : dc,
          )
        }
      })
    }
    // layers, with litter specks, roots in the duff and stones in the deep layer
    const L = [
      [GY, 6, clamp((s.ffmc - 60) / 36)],
      [GY + 6, 16, clamp(s.dmc / 80)],
      [GY + 22, H - GY - 22, clamp(s.dc / 500)],
    ] as const
    L.forEach(([y0, h, d], li) => {
      const base = mix(pal.soilW, pal.soilD, d)
      const dk = shade(base, 0.82)
      const lt = mix(base, [255, 240, 200], 0.12)
      const B0 = pk(base)
      const DK = pk(dk)
      const LT = pk(lt)
      for (let y = y0; y < y0 + h; y++) {
        const row = y * W
        for (let x = 0; x < W; x++) {
          const p = (x * 7 + y * 13 + li * 5) % 9
          px32[row + x] = p === 0 || (li === 0 && p === 4) ? DK : li === 0 && p === 7 ? LT : B0
        }
      }
      rect(0, y0, W, 1, shade(base, 0.6))
      if (li > 0) {
        const rv = li === 1 ? clamp((s.dmc - 25) / 70) : clamp((s.dc - 250) / 400)
        const ck = shade(base, 0.48)
        if (rv > 0)
          CRACKS.forEach((c) => {
            if (c.li !== li || c.o > rv * 1.2) return
            const n = Math.round(c.pts.length * clamp(rv * 1.25 - c.o * 0.3))
            for (let kk = 0; kk < n; kk++) put(c.pts[kk]![0], c.pts[kk]![1], ck)
          })
      }
      const root = shade(base, 0.66)
      if (li === 1)
        for (let r = 0; r < Math.round(W / 30); r++) {
          let x = Math.floor(hs(r * 3.3) * W)
          let y = y0 + 2 + Math.floor(hs(r * 5.1) * (h - 4))
          for (let kk = 0; kk < 9; kk++) {
            put(x, y, root)
            x++
            if (hs(r * 11 + kk) < 0.4) y += hs(r + kk * 2) < 0.5 ? 1 : -1
            y = clamp(y, y0 + 1, y0 + h - 2)
          }
        }
      if (li === 2)
        for (let r = 0; r < Math.round(W / 18); r++) {
          const x = Math.floor(hs(r * 7.7) * W)
          const y = y0 + 4 + Math.floor(hs(r * 2.9) * (h - 8))
          const rw = 2 + Math.floor(hs(r) * 3)
          rect(x, y, rw, 2, mix(base, [128, 124, 118], 0.55))
          rect(x, y, rw, 1, mix(base, [170, 166, 158], 0.5))
        }
      const wet = 1 - d
      const nw = Math.round(wet * wet * W * h * 0.025)
      for (let i = 0; i < nw; i++) {
        const x = (i * 71 + li * 13) % W
        const y = y0 + 2 + ((i * 29) % Math.max(1, h - 3))
        if (reduce || Math.sin(t * 2 + i) > -0.3) put(x, y, pal.water)
      }
    })
    // grass tufts on the litter: green when damp, straw when the fine fuels are dry (FFMC)
    const gd = clamp((s.ffmc - 74) / 18)
    const gC = mix([84, 140, 62], [204, 176, 98], gd)
    const gL = mix(gC, [255, 250, 220], 0.25)
    TUFTS.forEach((tf) => {
      const sw = Math.round((Math.sin(t * 3 + tf.ph) * wx.W) / 30)
      for (let kk = 1; kk <= tf.h; kk++)
        put(tf.x + (kk === tf.h ? sw : 0), GY - kk, kk === tf.h ? gL : gC)
      if (tf.h > 1) put(tf.x - 1, GY - 1, gC)
    })
    // rain: splashes on the ground, and puddles reflecting the sky after a soaking
    if (wx.R > 0.5) {
      const n = Math.round(Math.min(30, wx.R * 2))
      for (let i = 0; i < n; i++) {
        const ph = reduce ? 0.5 : (t * 1.7 + i * 0.37) % 1
        const x = Math.floor(hs(i * 3.7 + Math.floor(t * 1.7 + i * 0.37)) * W)
        if (ph < 0.4) {
          put(x, GY - 1, [220, 235, 245])
          put(x - 1, GY - 2, pal.water)
          put(x + 1, GY - 2, pal.water)
        }
      }
    }
    if (wx.R > 4)
      for (let i = 0; i < Math.round(W / 40); i++) {
        const x = Math.floor(hs(i * 9.1) * W)
        const pw = 4 + Math.floor(hs(i * 1.3) * 6)
        for (let kk = 0; kk < pw; kk++)
          put(
            x + kk,
            GY,
            dith(x + kk, GY, 0.5) ? mix(hor, pal.water, 0.4) : mix(hor, [255, 255, 255], 0.2),
          )
      }
    // deep-layer smoulder cue (DC)
    const dcG = clamp((s.dc - 200) / 400)
    const ne = Math.round(dcG * 60)
    for (let i = 0; i < ne; i++) {
      const x = (i * 89 + 7) % W
      const y = GY + 24 + ((i * 31) % (H - GY - 26))
      const tw = reduce ? 1 : Math.sin(t * 3 + i * 1.7)
      if (tw > 0.2) put(x, y, tw > 0.7 ? pal.fire2 : pal.ember)
    }
    /* fire: an illustration of how hard a new fire would burn on this day, scaled by FWI (and wind for lean).
       Not a model of a real fire. Low: creeping ground fire. High: wide surface fire. Very high and up: trees torch,
       then crown fire with a towering smoke column. */
    const ex = Math.round(W * 0.3)
    const lean = wx.W / 45
    if (fw < 1) {
      // too damp or not started: at most a glowing ember on the litter (FFMC)
      const f = clamp((s.ffmc - 70) / 31)
      if (f > 0.3) rect(ex, GY, 2, 2, pal.ember)
    } else {
      const front = Math.round(W * (0.05 + 0.62 * heat))
      const x0 = ex - Math.round(front * 0.3)
      const x1 = ex + Math.round(front * 0.7)
      const fh = Math.round(3 + 40 * Math.pow(heat, 1.4))
      const deep = Math.round(2 + clamp(s.bui / 120) * 12)
      // burned ground behind the front, and smouldering into the duff (BUI)
      for (let x = x0; x < ex; x++)
        for (let y = GY; y < GY + Math.min(6, deep); y++)
          put(x, y, (x + y) & 3 ? pal.char : shade(pal.char, 1.4))
      for (let i = 0; i < deep * 6; i++) {
        const x = x0 + ((i * 37) % Math.max(1, x1 - x0))
        const y = GY + 1 + ((i * 13) % deep)
        const tw = reduce ? 1 : Math.sin(t * 4 + i)
        if (tw > 0) put(x, y, tw > 0.6 ? pal.fire2 : pal.ember)
      }
      // torching / crowning trees inside the front
      TREES.forEach((tr, i) => {
        const tx = Math.round(tr.fx * W)
        const th = tr.h
        if (tx < x0 || tx > x1 || fw < 18) return
        const amt = clamp((fw - 18) / 14)
        const top = GY - th
        for (let r = Math.round(th * (1 - amt) * 0.8); r < th; r++) {
          const y = top + r
          const wd = Math.max(1, Math.round(r * 0.42))
          for (let kk = -wd; kk <= wd; kk++) {
            const n = (((kk * 7 + r * 13 + i * 5 + (reduce ? 0 : Math.floor(t * 10))) % 7) + 7) % 7
            put(tx + kk, y, n < 2 ? pal.fire2 : n < 4 ? pal.fire : n < 5 ? DEEP : pal.char)
          }
        }
        const tf = Math.round(th * amt * 1.1)
        for (let kk = 0; kk < tf; kk++) {
          const u = kk / tf
          const wv = Math.max(
            0,
            Math.round(
              (1 - u) * (2 + amt * 3) + (reduce ? 0 : Math.sin(t * 12 + kk * 0.7 + i) * 1.2),
            ),
          )
          for (let q = -wv; q <= wv; q++) {
            if (u > 0.7 && (q + kk) & 1) continue
            put(
              tx + q + Math.round(kk * lean),
              top - kk,
              u < 0.3 ? pal.fire2 : u < 0.7 ? pal.fire : DEEP,
            )
          }
        }
      })
      // the flame front: uneven tongues that flicker and lean with the wind
      const fr = reduce ? 0 : Math.floor(t * 12)
      for (let x = x0; x <= x1; x++) {
        const edge = Math.min(1, (x - x0 + 1) / 8, (x1 - x + 1) / 8)
        const hd = x >= ex ? 1 : 0.5
        const nz = reduce
          ? 0.7
          : (Math.sin(x * 0.37 + t * 7) +
              Math.sin(x * 0.91 - t * 11) +
              Math.sin(x * 0.13 + t * 3) +
              3) /
            6
        const h = Math.round(fh * edge * hd * (0.35 + 0.75 * nz * nz))
        for (let kk = 0; kk < h; kk++) {
          const u = kk / h
          if (u > 0.7 && (x + kk + fr) & 1) continue
          if (u > 0.85 && (x * 3 + kk + fr) % 3) continue
          const c = kk < 2 && h > 5 ? WHITEHOT : u < 0.22 ? pal.fire2 : u < 0.6 ? pal.fire : DEEP
          put(x + Math.round(kk * lean * 0.6), GY - 1 - kk, c)
        }
      }
      // sparks popping off the front, arcing and fading
      if (!reduce) {
        const nsp = 4 + Math.round(heat * 26)
        for (let i = 0; i < nsp; i++) {
          const sd = hs(i * 7.31)
          const p = (t * (0.9 + sd * 0.8) + sd * 5) % 1
          const sx0 =
            x0 + Math.floor(hs(i * 3.7 + Math.floor(t * (0.9 + sd * 0.8) + sd * 5)) * (x1 - x0 + 1))
          const y = GY - 2 - Math.round((1.4 * p - p * p) * fh * 0.9)
          const x = sx0 + Math.round(p * (lean * 10 + (sd - 0.5) * 8))
          if (p < 0.85 && (i + Math.floor(t * 20)) % 4)
            put(x, y, p < 0.4 ? [255, 244, 190] : pal.fire2)
        }
      }
      // smoke: a column from the front, bent by the wind; a white cap on extreme days
      const nsm = Math.round(10 + heat * 110)
      const cx = Math.round((ex + x1) / 2)
      const colTop = Math.max(2, GY - fh - 50 * heat)
      for (let i = 0; i < nsm; i++) {
        const ph = reduce ? i / nsm : (t * 0.22 + i / nsm) % 1
        const y = GY - fh * 0.5 - ph * (GY - fh * 0.5 - colTop)
        const spread = 2 + ph * (4 + heat * 18)
        const x = cx + ph * ph * wx.W * 0.9 + Math.sin(i * 2.3) * spread
        const w = 1 + Math.round((1 + heat * 5) * ph)
        const c =
          ph > 0.62 && fw >= 30
            ? mix(pal.smoke, pal.cap, clamp((ph - 0.62) * 4))
            : mix(pal.smokeD, pal.smoke, ph)
        for (let yy = 0; yy < w; yy++)
          for (let xx = 0; xx < w; xx++)
            if (xx * xx + yy * yy <= w * w * 0.9 || w < 3) put(x + xx - w / 2, y + yy - w / 2, c)
      }
      // ash drifting down over everything on very high and extreme days
      if (fw >= 24) {
        const na = Math.round(clamp((fw - 24) / 20) * 45)
        for (let i = 0; i < na; i++) {
          const sd = hs(i * 4.9 + 1)
          const p = reduce ? sd : (t * (0.06 + sd * 0.05) + sd) % 1
          const y = Math.round(p * (GY + 8))
          const x = Math.round(
            ((sd * W * 1.7 + p * wx.W * 1.6 + Math.sin(t * 1.5 + i) * 3) % (W + 20)) - 10,
          )
          put(x, y, i % 3 ? [214, 208, 200] : [150, 144, 138])
        }
      }
      // embers carried downwind
      if (fw >= 15) {
        const nem = Math.round((fw - 15) * 2.2)
        for (let i = 0; i < nem; i++) {
          const ph = reduce ? i / nem : (t * 0.5 + i * 0.137) % 1
          put(
            ex + ph * W * 0.6 * (0.3 + lean),
            GY - fh * 0.5 - Math.sin(ph * 3) * fh * 0.8 - ((i * 7) % 9),
            i & 1 ? pal.fire2 : pal.ember,
          )
        }
      }
    }
    if (fw >= 1) {
      const gx = Math.round(W * 0.3 + W * 0.62 * heat * 0.2)
      const gy = GY - 4
      const Rg = 14 + heat * 60
      const amt = 0.18 + heat * 0.32
      const x0 = Math.max(0, Math.floor(gx - Rg * 1.4))
      const x1 = Math.min(W, gx + Rg * 1.4)
      const fl = new Float32Array(W)
      for (let x = x0; x < x1; x++) fl[x] = amt * (0.9 + 0.1 * Math.sin(t * 9 + x * 0.3))
      for (let y = Math.max(0, Math.floor(gy - Rg)); y < Math.min(H, gy + Rg * 0.6); y++) {
        const dy = (y - gy) / Rg
        const dy2 = dy * dy
        for (let x = x0; x < x1; x++) {
          const dx = (x - gx) / (1.4 * Rg)
          const d2 = dx * dx + dy2
          if (d2 >= 1) continue
          const d = Math.sqrt(d2)
          const g = (1 - d) * (1 - d) * fl[x]!
          const i = (y * W + x) * 4
          D[i] = D[i]! + (255 - D[i]!) * g
          D[i + 1] = D[i + 1]! + (150 - D[i + 1]!) * g * 0.7
          D[i + 2] = D[i + 2]! + (60 - D[i + 2]!) * g * 0.4
        }
      }
    }
    if (wx.T > 25 && wx.R < 0.5 && !reduce) {
      const amp = clamp((wx.T - 25) / 8) * 1.4
      const row = new Uint32Array(W)
      for (let y = GY - 14; y < GY; y++) {
        const sh = Math.round(Math.sin(y * 1.7 + t * 6) * amp * (1 - (GY - y) / 16))
        if (!sh) continue
        const r0 = y * W
        row.set(px32.subarray(r0, r0 + W))
        for (let x = 0; x < W; x++) px32[r0 + x] = row[clamp(x - sh, 0, W - 1)]!
      }
    }
    ctx.putImageData(img, 0, 0)
    if (!reduce) raf = requestAnimationFrame(draw)
  }

  function wake() {
    size()
    if (!raf) raf = requestAnimationFrame(draw)
  }

  // redraw when the canvas changes size or the colour scheme changes
  const ro =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          size()
          if (reduce) wake()
        })
  const mq = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-color-scheme: dark)')
  const onTheme = () => {
    pal = readPalette()
    if (reduce) wake()
  }
  const mo = new MutationObserver(onTheme)

  return {
    start: () => {
      ro?.observe(cv)
      mq?.addEventListener('change', onTheme)
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      pal = readPalette()
      wake()
    },
    update: (s) => {
      state = s
      // the animation loop picks up the new day by itself; a still scene draws once
      if (reduce || !raf) wake()
    },
    dispose: () => {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      ro?.disconnect()
      mq?.removeEventListener('change', onTheme)
      mo.disconnect()
    },
  }
}
