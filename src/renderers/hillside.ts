// Fire lab's voxel hillside: the FBP fire ellipse on a tilted plot, drawn with three.js r128.
// A faithful port of the legacy `lab` scene (legacy/index.html, EN copy lines 4846–5029):
// same scene, palette, trees, flames, smoke, embers and wind, frame for frame, so screenshots
// can be compared. This module pulls in three.js, so the app loads it on demand.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { rng, type FireLabResult } from '../engine/index.ts'
import type { LabSetup } from '../store/lab.ts'
import { cssVar } from './color.ts'

export interface HillsideState {
  /** The fire after the chosen time */
  res: FireLabResult
  /** Half the plot's width, metres */
  E: number
  setup: LabSetup
  /** Wind speed the lab uses, km/h */
  ws: number
}

export interface HillsideRenderer {
  /** Sizes the canvas and starts the animation (again, after the view was hidden). */
  start: () => void
  update: (s: HillsideState) => void
  dispose: () => void
}

export interface HillsideOptions {
  /** True while the lab's view is hidden: the loop stops until `start` */
  isHidden: () => boolean
  /** prefers-reduced-motion: no flicker, embers, wind or turntable */
  reduce: boolean
}

type TreeKind = 'con' | 'aspen' | 'leaf' | 'log'
interface Tree {
  x: number
  z: number
  kind: TreeKind
  style: string
  h: number
  w: number
  seed: number
  yaw: number
  cj: number
  rot: boolean
}

/** Ground tiles per side. */
const G = 48
const MAXF = 5000
const MAXS = 500
const MAXE = 320
const MAXW = 36
/** Seconds of no touch before the plot turns by itself, ms. */
const IDLE_MS = 9000

const STYLE: Partial<Record<string, string>> = {
  C1: 'spruce',
  C2: 'spruce',
  C3: 'pine',
  C4: 'youngpine',
  C5: 'redpine',
  C6: 'spruce',
  C7: 'pine',
  M1: 'spruce',
  M2: 'spruce',
}
const DENSITY: Record<string, number> = {
  C1: 0.16,
  C2: 0.4,
  C3: 0.3,
  C4: 0.5,
  C5: 0.18,
  C6: 1,
  C7: 0.14,
  D1: 0.32,
  M1: 0.38,
  M2: 0.38,
  S1: 0.45,
  S2: 0.5,
  S3: 0.6,
  O1a: 0,
  O1b: 0,
}
const HEIGHT: Partial<Record<string, number>> = {
  C1: 2.2,
  C2: 3.2,
  C3: 4.4,
  C4: 2.4,
  C5: 5,
  C6: 3.4,
  C7: 4.2,
  D1: 3.8,
  M1: 3.4,
  M2: 3.4,
}
const WIDE: Partial<Record<string, number>> = { C1: 0.75, C7: 1.15, C5: 1.1 }
/** Crown tiers per tree style: trunk share of height, then [width, height share] per tier. */
const TIERS: Record<string, [number, [number, number][]]> = {
  spruce: [
    0.18,
    [
      [0.92, 0.17],
      [0.74, 0.16],
      [0.56, 0.16],
      [0.38, 0.15],
      [0.2, 0.12],
    ],
  ],
  youngpine: [
    0.3,
    [
      [0.78, 0.24],
      [0.56, 0.22],
      [0.3, 0.16],
    ],
  ],
  pine: [
    0.6,
    [
      [0.82, 0.24],
      [0.56, 0.14],
    ],
  ],
  redpine: [
    0.55,
    [
      [1.0, 0.25],
      [0.7, 0.16],
    ],
  ],
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

export function createHillside(cv: HTMLCanvasElement, opts: HillsideOptions): HillsideRenderer {
  const T = THREE
  const reduce = opts.reduce
  // throws when the browser has WebGL turned off; the wrapper shows the legacy message
  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: false })
  renderer.setPixelRatio(0.5)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1.4, 0.01, 50)
  camera.position.set(1.3, 1.72, 2.5)
  const controls = new OrbitControls(camera, cv)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 1.2
  controls.maxDistance = 5
  controls.maxPolarAngle = 1.38
  controls.target.set(0, 0.05, 0)
  controls.update()
  // left alone for a while, the diorama turns slowly like a turntable; any touch stops it
  controls.autoRotateSpeed = 0.35
  let idle = 0
  const touch = () => {
    idle = performance.now()
    controls.autoRotate = false
  }
  touch()
  cv.addEventListener('pointerdown', touch)
  cv.addEventListener('wheel', touch, { passive: true })
  // keyboard (chunk 10, not in legacy): arrows turn the diorama around its centre and tilt it,
  // + and - move closer or further, within the same limits as dragging and the wheel
  const orbit = new T.Spherical()
  const offset = new T.Vector3()
  const onKey = (e: KeyboardEvent) => {
    const turn = { ArrowLeft: -0.15, ArrowRight: 0.15 }[e.key] ?? 0
    const tilt = { ArrowUp: -0.1, ArrowDown: 0.1 }[e.key] ?? 0
    const zoom = { '+': 0.9, '=': 0.9, '-': 1.1, _: 1.1 }[e.key] ?? 1
    if (!turn && !tilt && zoom === 1) return
    e.preventDefault()
    touch()
    offset.copy(camera.position).sub(controls.target)
    orbit.setFromVector3(offset)
    orbit.theta += turn
    orbit.phi = Math.min(controls.maxPolarAngle, Math.max(0.1, orbit.phi + tilt))
    orbit.radius = Math.min(
      controls.maxDistance,
      Math.max(controls.minDistance, orbit.radius * zoom),
    )
    offset.setFromSpherical(orbit)
    camera.position.copy(controls.target).add(offset)
    controls.update()
  }
  cv.addEventListener('keydown', onKey)

  scene.add(new T.HemisphereLight(0xffffff, 0x4a4034, 0.75))
  const sun = new T.DirectionalLight(0xffffff, 0.65)
  sun.position.set(-1.4, 2.6, 1.1)
  scene.add(sun)
  const tilt = new T.Group()
  scene.add(tilt)
  const box = new T.BoxGeometry(1, 1, 1)
  box.translate(0, 0.5, 0)
  const mk = (mat: THREE.Material, n: number, parent?: THREE.Object3D) => {
    const m = new T.InstancedMesh(box, mat, n)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)
    m.count = 0
    ;(parent ?? scene).add(m)
    return m
  }
  const tiles = mk(new T.MeshLambertMaterial({ color: 0xffffff }), G * G, tilt)
  // ground tiles never move (the tilt group carries the slope), so their sizes and places are set once
  {
    const M = new T.Matrix4()
    const sz = 2 / G
    let n = 0
    for (let i = 0; i < G; i++)
      for (let j = 0; j < G; j++) {
        const hh = 0.02 + ((i * 7 + j * 13) % 5) * 0.002
        M.makeScale(sz, hh, sz)
        M.setPosition(-1 + (i + 0.5) * sz, -hh, -1 + (j + 0.5) * sz)
        tiles.setMatrixAt(n++, M)
      }
    tiles.count = n
    tiles.instanceMatrix.needsUpdate = true
  }
  const C = (c: number) => new T.Color(c)
  const K = {
    CHAR: C(0x2b2522),
    ASH: C(0x4a423c),
    WASH: C(0x8b8580),
    EMB: C(0xd8481a),
    EMB2: C(0xf08a24),
    GREEN: C(0x6aa255),
    BARE: C(0x9c907f),
    SCORCH: C(0xa8803e),
    BARK: C(0x5e4430),
    LOG: C(0x9a7650),
    FY: C(0xffd54a),
    FO: C(0xff8a1f),
    FR: C(0xd8341a),
    FW: C(0xfff1b8),
    SMD: C(0x55585c),
    SML: C(0xc4c7ca),
    SPR: C(0x2f5f3c),
    SPR2: C(0x264f32),
    PIN: C(0x52803c),
    PIN2: C(0x426b36),
    ASP: C(0xd9d3c3),
    WC: C(0xffffff),
  }
  const trunks = mk(new T.MeshLambertMaterial({ color: 0xffffff }), G * G)
  const crowns = mk(new T.MeshLambertMaterial({ color: 0xffffff }), G * G * 6)
  const logs = mk(new T.MeshLambertMaterial({ color: 0xffffff }), G * G * 2)
  const flames = mk(new T.MeshBasicMaterial({ color: 0xffffff }), MAXF)
  const smoke = mk(
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
    MAXS,
  )
  const embers = mk(new T.MeshBasicMaterial({ color: 0xffffff }), MAXE)
  const wind = mk(
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }),
    MAXW,
  )
  // the plot sits on a block of earth, like a diorama: soil over subsoil over stone
  ;(
    [
      [0.05, 0x3b2e22],
      [0.07, 0x6a5036],
      [0.06, 0x7c766c],
    ] as const
  ).reduce((y, [h, c]) => {
    const b = new T.Mesh(new T.BoxGeometry(2, h, 2), new T.MeshLambertMaterial({ color: c }))
    b.position.set(0, y - h / 2, 0)
    tilt.add(b)
    return y - h
  }, -0.02)
  const glow = new T.PointLight(0xff7a2a, 0, 1.8, 2)
  scene.add(glow)
  const arrow = new T.ArrowHelper(
    new T.Vector3(0, 0, -1),
    new T.Vector3(0, 0.6, 0),
    0.55,
    0x2d6cdf,
    0.16,
    0.1,
  )
  scene.add(arrow)
  const up = new T.ArrowHelper(
    new T.Vector3(0, 0, -1),
    new T.Vector3(0.85, 0.03, 0.8),
    0.3,
    0xf2efe6,
    0.09,
    0.06,
  )
  tilt.add(up)
  const ign = new T.Mesh(
    new T.BoxGeometry(0.03, 0.03, 0.03),
    new T.MeshBasicMaterial({ color: 0xffe28a }),
  )
  tilt.add(ign)

  const sizer = () => {
    const w = cv.clientWidth
    const h = cv.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  // sky: a soft vertical gradient from the theme colour, with fog so the far side of the plot fades a little
  let skyTex: THREE.CanvasTexture | null = null
  const sky = () => {
    const bg = new T.Color(cssVar('--lab-bg') || '#9db3c0')
    const g = document.createElement('canvas')
    g.width = 2
    g.height = 64
    const c2 = g.getContext('2d')
    if (!c2) return
    const gr = c2.createLinearGradient(0, 0, 0, 64)
    const top = bg.clone().offsetHSL(0, 0.06, -0.2)
    const hor = bg.clone().lerp(new T.Color(0xfff4e0), 0.28)
    gr.addColorStop(0, '#' + top.getHexString())
    gr.addColorStop(0.62, '#' + bg.getHexString())
    gr.addColorStop(1, '#' + hor.getHexString())
    c2.fillStyle = gr
    c2.fillRect(0, 0, 2, 64)
    const tx = new T.CanvasTexture(g)
    tx.magFilter = T.NearestFilter
    skyTex?.dispose()
    skyTex = tx
    scene.background = tx
    scene.fog = new T.Fog(bg, 3.2, 6.5)
  }

  const s = () => 2 / G
  let state: HillsideState | null = null
  let built: { fuel: string; pc: number; cur: number } | null = null
  let trees: Tree[] = []
  let base = new T.Color()
  let raf = 0

  function build(st: LabSetup) {
    const r = rng(42)
    const f = st.fuel
    const sz = s()
    trees = []
    const dens = DENSITY[f] ?? 0
    const hgt = HEIGHT[f] || 1
    const wide = WIDE[f] || 1
    const even = f === 'C6'
    for (let i = 0; i < G; i++)
      for (let j = 0; j < G; j++) {
        if (even && (i % 2 || j % 2)) continue
        if (r() > dens) continue
        const kind: TreeKind =
          f[0] === 'S'
            ? 'log'
            : f === 'D1'
              ? 'aspen'
              : f === 'M1'
                ? r() * 100 < st.pc
                  ? 'con'
                  : 'aspen'
                : f === 'M2'
                  ? r() * 100 < st.pc
                    ? 'con'
                    : 'leaf'
                  : 'con'
        const jx = even ? 0 : (r() - 0.5) * 0.5 * sz
        const jz = even ? 0 : (r() - 0.5) * 0.5 * sz
        // the property order matches the legacy object literal: each field draws from rng in turn
        const x = -1 + (i + 0.5) * sz + jx
        const z = -1 + (j + 0.5) * sz + jz
        const style = kind === 'con' ? (STYLE[f] ?? 'spruce') : kind
        const h = hgt * (even ? 0.95 + 0.1 * r() : 0.6 + 0.8 * r())
        const w = wide * (even ? 1 : 0.8 + 0.4 * r())
        const seed = r()
        const yaw = even ? 0 : (r() * Math.PI) / 2
        const cj = (r() - 0.5) * 0.09
        const rot = r() < 0.5
        trees.push({ x, z, kind, style, h, w, seed, yaw, cj, rot })
      }
    const curing = st.cur / 100
    base = new T.Color(
      f[0] === 'O'
        ? 0x5d7f2e
        : f[0] === 'S'
          ? 0x6e5a3a
          : f === 'D1' || f === 'M1'
            ? 0x6f6448
            : 0x4d5a34,
    )
    if (f[0] === 'O') base.lerp(new T.Color(0xb59b5c), curing)
    built = { fuel: st.fuel, pc: st.pc, cur: st.cur }
    ver++
  }

  interface Ellipse {
    a: number
    b: number
    cx: number
    cz: number
    ox: number
    oz: number
    u: { x: number; z: number }
    v: { x: number; z: number }
  }
  function ell(res: FireLabResult, E: number): Ellipse {
    const a = Math.max((res.dh + res.db) / 2 / E, 1e-6)
    const b = Math.max(res.df / E, 1e-6)
    const off = (res.dh - res.db) / 2 / E
    const az = (res.raz * Math.PI) / 180
    const u = { x: Math.sin(az), z: -Math.cos(az) }
    const v = { x: Math.cos(az), z: Math.sin(az) }
    const ox = -0.62 * u.x
    const oz = -0.62 * u.z
    return { a, b, cx: ox + u.x * off, cz: oz + u.z * off, ox, oz, u, v }
  }
  const rOf = (e: Ellipse, x: number, z: number): [number, number] => {
    const dx = x - e.cx
    const dz = z - e.cz
    const al = (dx * e.u.x + dz * e.u.z) / e.a
    const ac = (dx * e.v.x + dz * e.v.z) / e.b
    return [Math.sqrt(al * al + ac * ac), Math.atan2(ac, al)]
  }

  /* What only changes with the inputs (each tile's place on the burn, the trees and logs) is laid out again only
     when they change; each frame redraws just the burning ring, smouldering spots, flames, smoke, embers and wind. */
  let ver = 0
  let drawnV = -1
  let live: [number, number, number, THREE.Color | null][] = []
  let ringIdx: [number, number, number][] = []
  let litT: [number, number, number, number, number, number][] = []

  function frame(now: number) {
    raf = 0
    if (opts.isHidden() || !state) return
    const { res, E, setup: st } = state
    if (!built || built.fuel !== st.fuel || built.pc !== st.pc || built.cur !== st.cur) build(st)
    const t = reduce ? 0 : now / 1000
    const sz = s()
    const M = new T.Matrix4()
    const col = new T.Color()
    const { CHAR, ASH, WASH, EMB, EMB2, GREEN, BARE, SCORCH, BARK, LOG } = K
    const { FY, FO, FR, FW, SMD, SML, SPR, SPR2, PIN, PIN2, ASP, WC } = K
    tilt.rotation.x = Math.atan(st.ps / 100)
    const waz = (((st.wd + 360) % 360) * Math.PI) / 180
    const wdir = new T.Vector3(Math.sin(waz), 0, -Math.cos(waz))
    arrow.setDirection(wdir)
    arrow.position.copy(
      wdir
        .clone()
        .multiplyScalar(-0.28)
        .add(new T.Vector3(0, 0.66, 0)),
    )
    const e = ell(res, E)
    const crown = res.ft !== 'S'
    ign.position.set(e.ox, 0.03, e.oz)
    // trees, flames and smoke live in world space so they stay upright on any slope
    const th0 = Math.atan(st.ps / 100)
    const sinT = Math.sin(th0)
    const cosT = Math.cos(th0)
    const sink = sz * 0.5 * Math.tan(th0)
    const P = new T.Vector3()
    const Q = new T.Quaternion()
    const SC = new T.Vector3()
    const UP = new T.Vector3(0, 1, 0)
    const wy = (_x: number, z: number) => -z * sinT - sink
    const put = (
      mesh: THREE.InstancedMesh,
      idx: number,
      x: number,
      z: number,
      y: number,
      w: number,
      h: number,
      d: number,
      yaw: number,
      c: THREE.Color,
    ) => {
      P.set(x, wy(x, z) + y, z * cosT)
      Q.setFromAxisAngle(UP, yaw)
      SC.set(w, h, d)
      M.compose(P, Q, SC)
      mesh.setMatrixAt(idx, M)
      mesh.setColorAt(idx, c)
    }
    let nf = 0
    let ns = 0
    const flame = (x: number, z: number, y: number, w: number, hgt: number, seed: number) => {
      const k = Math.max(1, Math.round(hgt / w))
      for (let q = 0; q < k && nf < MAXF; q++) {
        if (!reduce && q === k - 1 && Math.sin(t * 12 + seed * 50) < 0) break
        const ww = w * (1 - q / (k + 1))
        put(
          flames,
          nf,
          x + (reduce ? 0 : Math.sin(t * 9 + seed * 30 + q) * w * 0.15),
          z,
          y + q * w,
          ww,
          w,
          ww,
          0,
          q === 0 && k > 3 ? FW : q < k * 0.35 ? FY : q < k * 0.75 ? FO : FR,
        )
        nf++
      }
    }
    if (drawnV !== ver) {
      drawnV = ver
      // ground tiles: burned (pale ash where it burned first, black char nearer the front), the burning ring, or unburned with a scorch band
      live = []
      ringIdx = []
      let n = 0
      for (let i = 0; i < G; i++)
        for (let j = 0; j < G; j++, n++) {
          const x = -1 + (i + 0.5) * sz
          const z = -1 + (j + 0.5) * sz
          const [rr, ph] = rOf(e, x, z)
          const hj = ((((i * 73856093) ^ (j * 19349663)) >>> 0) % 1000) / 1000
          if (rr < 0.94) {
            col.copy(rr < 0.55 ? WASH : rr < 0.8 ? ASH : CHAR).multiplyScalar((i + j) & 1 ? 1 : 0.9)
            if (rr > 0.45 && hj < 0.07) live.push([n, hj, rr, col.clone()])
          } else if (rr < 1.04) {
            ringIdx.push([x, z, ph])
            live.push([n, -1, i * 3 + j * 5, null])
          } else {
            col.copy(base).multiplyScalar((i + j) & 1 ? 1 : 0.92)
            if (rr < 1.12) col.lerp(SCORCH, ((1.12 - rr) / 0.08) * 0.45)
          }
          tiles.setColorAt(n, col)
        }
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true
      const tint = (c: THREE.Color, j: number) => col.copy(c).offsetHSL(0, 0, j)
      let nt = 0
      let nc = 0
      let nl = 0
      litT = []
      for (const tr of trees) {
        const x = tr.x
        const z = tr.z
        const [rr, ph] = rOf(e, x, z)
        const burned = rr < 0.96
        const front = rr >= 0.84 && rr < 1.0 && Math.cos(ph) > -0.3
        const gone = burned && crown && tr.seed < res.cfb
        const lit = crown && front && tr.seed < res.cfb
        if (tr.kind === 'log') {
          const L = sz * 0.85
          const R = sz * 0.22
          put(
            logs,
            nl++,
            x,
            z,
            0,
            L,
            R,
            R,
            tr.yaw + (tr.rot ? 0 : Math.PI / 2),
            burned ? CHAR : tint(LOG, tr.cj),
          )
          put(
            logs,
            nl++,
            x,
            z,
            R,
            L * 0.6,
            R,
            R,
            tr.yaw + (tr.rot ? Math.PI / 2 : 0),
            burned ? CHAR : tint(LOG, tr.cj),
          )
          continue
        }
        const th = tr.h * sz
        const ww = tr.w * sz
        if (tr.kind === 'con') {
          const [tf, tiers] = TIERS[tr.style] ?? TIERS.spruce!
          const trunkH = th * tf
          const pineish = tr.style !== 'spruce'
          put(
            trunks,
            nt++,
            x,
            z,
            0,
            sz * 0.2,
            gone ? th * 0.85 : trunkH,
            sz * 0.2,
            tr.yaw,
            burned ? CHAR : BARK,
          )
          if (!gone) {
            let y = trunkH
            tiers.forEach(([w, hh], q) => {
              const H2 = th * hh
              put(
                crowns,
                nc++,
                x,
                z,
                y,
                ww * w,
                H2,
                ww * w,
                tr.yaw + q * 0.3,
                burned ? SCORCH : tint(pineish ? (q & 1 ? PIN2 : PIN) : q & 1 ? SPR2 : SPR, tr.cj),
              )
              y += H2
            })
          }
        } else if (tr.kind === 'aspen') {
          const trunkH = th * 0.72
          put(trunks, nt++, x, z, 0, sz * 0.14, trunkH, sz * 0.14, tr.yaw, burned ? CHAR : ASP)
          if (!gone) {
            put(
              crowns,
              nc++,
              x,
              z,
              trunkH * 0.75,
              ww * 0.55,
              th * 0.22,
              ww * 0.35,
              tr.yaw,
              burned ? SCORCH : tint(BARE, tr.cj),
            )
            put(
              crowns,
              nc++,
              x,
              z,
              trunkH,
              ww * 0.35,
              th * 0.2,
              ww * 0.55,
              tr.yaw,
              burned ? SCORCH : tint(BARE, tr.cj),
            )
          }
        } else {
          const trunkH = th * 0.45
          put(trunks, nt++, x, z, 0, sz * 0.2, trunkH, sz * 0.2, tr.yaw, burned ? CHAR : BARK)
          if (!gone) {
            put(
              crowns,
              nc++,
              x,
              z,
              trunkH,
              ww * 0.95,
              th * 0.38,
              ww * 0.95,
              tr.yaw,
              burned ? SCORCH : tint(GREEN, tr.cj),
            )
            put(
              crowns,
              nc++,
              x,
              z,
              trunkH + th * 0.38,
              ww * 0.6,
              th * 0.16,
              ww * 0.6,
              tr.yaw,
              burned ? SCORCH : tint(GREEN, tr.cj + 0.03),
            )
          }
        }
        if (lit) litT.push([x, z, th * 0.3, sz * 0.9, th * 1.7, tr.seed])
      }
      trunks.count = nt
      crowns.count = nc
      logs.count = nl
      for (const m of [trunks, crowns, logs]) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
    }
    // the burning ring flickers and a few spots behind it still smoulder
    for (const [n, hj, a, c0] of live) {
      if (hj < 0) col.copy(Math.sin(t * 6 + a) > 0 ? EMB : EMB2)
      else {
        col.copy(c0!)
        const g = reduce ? 0.5 : Math.max(0, Math.sin(t * (1.5 + hj * 20) + hj * 60))
        if (g > 0.3) col.lerp(EMB, (g - 0.3) * 1.2 * clamp((a - 0.45) * 2.5))
      }
      tiles.setColorAt(n, col)
    }
    if (live.length && tiles.instanceColor) tiles.instanceColor.needsUpdate = true
    for (const f of litT) flame(...f)
    // surface flames on the ring, sized by intensity around the ellipse
    const lmax = Math.log10(1 + 60000)
    for (const [x, z, ph] of ringIdx) {
      const c = Math.cos(ph)
      const sn = Math.sin(ph)
      const I = res.hfi * Math.max(c, 0) ** 2 + res.ffi * sn * sn + res.bfi * Math.max(-c, 0) ** 2
      const hf = clamp(Math.log10(1 + I) / lmax)
      flame(x, z, 0, sz * 0.8, sz * (0.8 + hf * hf * 7), x * 13 + z * 7)
      if (c > 0.7 && ns < MAXS && (((x * 97 + z * 53) % 1) + 1) % 1 < 0.5) {
        const hh = clamp(Math.log10(1 + res.hfi) / lmax)
        for (let q = 0; q < 4 && ns < MAXS; q++) {
          const ph2 = (t * 0.3 + q / 4 + Math.abs(x * z * 9)) % 1
          const w = sz * (0.5 + ph2 * (1.4 + 3.2 * hh))
          P.set(
            x + wdir.x * ph2 * (0.3 + 0.6 * hh) + Math.sin(q * 2.1 + x * 40) * sz * ph2,
            wy(x, z) + sz * 2 + ph2 * (0.5 + 1.5 * hh),
            z * cosT + wdir.z * ph2 * (0.3 + 0.6 * hh) + Math.cos(q * 1.7 + z * 40) * sz * ph2,
          )
          Q.set(0, 0, 0, 1)
          SC.set(w, w, w)
          M.compose(P, Q, SC)
          smoke.setMatrixAt(ns, M)
          smoke.setColorAt(ns, col.copy(SMD).lerp(SML, ph2))
          ns++
        }
      }
    }
    // embers lofted from the head fire and carried downwind; an orange glow that lights nearby trees
    const hf = clamp(Math.log10(1 + res.hfi) / lmax)
    const hx = e.cx + e.u.x * e.a
    const hz = e.cz + e.u.z * e.a
    let ne = 0
    glow.position.set(hx, wy(hx, hz) + 0.15, hz * cosT)
    glow.intensity =
      res.hfi > 0
        ? (0.5 + 2.2 * hf) * (reduce ? 1 : 0.85 + 0.15 * Math.sin(t * 13) + 0.05 * Math.sin(t * 31))
        : 0
    if (!reduce && res.hfi > 0) {
      const nE = Math.round(MAXE * hf * hf * 0.6)
      const ws = state.ws
      for (let q = 0; q < nE; q++) {
        const sd = (q * 0.6180339) % 1
        const p = (t * (0.35 + 0.3 * sd) + sd * 7) % 1
        const an = (sd - 0.5) * 2.2
        const bx = e.cx + e.u.x * e.a * Math.cos(an) + e.v.x * e.b * Math.sin(an)
        const bz = e.cz + e.u.z * e.a * Math.cos(an) + e.v.z * e.b * Math.sin(an)
        const dr = p * (0.15 + (0.5 * ws) / 60)
        const x = bx + wdir.x * dr + Math.sin(t * 3 + q) * 0.02
        const z = bz + wdir.z * dr + Math.cos(t * 2.7 + q) * 0.02
        const w = sz * (0.32 - 0.2 * p)
        P.set(x, wy(bx, bz) + 0.05 + p * (0.2 + 0.6 * hf), z * cosT)
        Q.set(0, 0, 0, 1)
        SC.set(w, w, w)
        M.compose(P, Q, SC)
        embers.setMatrixAt(ne, M)
        embers.setColorAt(ne, p < 0.5 ? FY : p < 0.8 ? FO : FR)
        ne++
      }
    }
    embers.count = ne
    // wind streaks drift across above the trees, faster and more of them in stronger wind
    let nw = 0
    if (!reduce) {
      const ws = state.ws
      const nW = Math.min(MAXW, Math.round(ws / 2))
      const side = new T.Vector3(-wdir.z, 0, wdir.x)
      for (let q = 0; q < nW; q++) {
        const sd = (q * 0.7548776) % 1
        const p = (t * (0.08 + ws / 400) + sd * 3.7) % 1
        const off = (sd - 0.5) * 2.2
        const d = (p - 0.5) * 2.6
        const len = 0.06 + ws / 400
        P.set(side.x * off + wdir.x * d, 0.35 + ((q * 0.381) % 1) * 0.5, side.z * off + wdir.z * d)
        Q.setFromAxisAngle(UP, Math.atan2(wdir.x, wdir.z))
        SC.set(0.012, 0.012, len * Math.sin(p * Math.PI))
        M.compose(P, Q, SC)
        wind.setMatrixAt(nw, M)
        wind.setColorAt(nw, WC)
        nw++
      }
    }
    wind.count = nw
    if (!reduce) controls.autoRotate = performance.now() - idle > IDLE_MS
    flames.count = nf
    smoke.count = ns
    for (const m of [flames, smoke, embers, wind]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    controls.update()
    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }

  // the legacy init: size the canvas now and whenever it changes, and follow the colour scheme
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => sizer())
  ro?.observe(cv)
  sizer()
  const mq = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-color-scheme: dark)')
  const mo = new MutationObserver(sky)
  sky()
  mq?.addEventListener('change', sky)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  return {
    start: () => {
      if (!raf) raf = requestAnimationFrame(frame)
    },
    update: (next) => {
      state = next
      // a new result redraws the burn; the trees are laid out again when the fuel, conifer share or curing changes
      ver++
    },
    dispose: () => {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      ro?.disconnect()
      mq?.removeEventListener('change', sky)
      mo.disconnect()
      cv.removeEventListener('pointerdown', touch)
      cv.removeEventListener('wheel', touch)
      cv.removeEventListener('keydown', onKey)
      controls.dispose()
      scene.traverse((o) => {
        const m = o as Partial<THREE.Mesh>
        m.geometry?.dispose()
        const mat = m.material
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose()
      })
      skyTex?.dispose()
      renderer.dispose()
    },
  }
}
