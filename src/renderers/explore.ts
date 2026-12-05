// What drives what: the live SVG chart (legacy module `explore`: txt, frame, axes, nice, lineData,
// drawLine, ramp, rampColor, drawHeat, drawIn and the pointer reading in `at`).
// Builds the same markup strings as legacy and sets innerHTML, so the two pages draw identical SVG.
import {
  EXPLORE_SPEC,
  sampleXs,
  type ExploreInputs,
  type ExploreKey,
  type HeatTopic,
  type LineLabel,
  type LineTopic,
  type Topic,
} from '../engine/explore.ts'
import { cssVar, hex, type RGB } from './color.ts'

/** Chart text in the page's language, built by the caller from src/i18n. */
export interface ChartText {
  /** Axis titles */
  xLabel: string
  yLabel: string
  lineLabel: (lab: LineLabel) => string
  /** Rain threshold label, e.g. "FFMC 0.5 mm" */
  vline: (code: 'ffmc' | 'dmc' | 'dc', mm: number) => string
  /** Heat map key title */
  keyLab: string
  /** Danger class key labels, Low to Extreme */
  keyClasses: readonly string[]
}

export interface ChartState {
  topic: Topic
  P: ExploreInputs
  sweeping: boolean
  text: ChartText
}

const M = { L: 56, R: 84, T: 18, B: 40 }
const DANGER_COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)']
const DANGER_MAX = [5, 10, 20, 30, Infinity]
const dangerColor = (v: number) => DANGER_COLORS[DANGER_MAX.findIndex((m) => v < m)]!

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

interface TxtOpt {
  fs?: number
  pix?: boolean
  c?: string
  a?: string
  w?: number
}
const txt = (x: number, y: number, s: string, o?: TxtOpt) =>
  '<text x="' +
  x.toFixed(1) +
  '" y="' +
  y.toFixed(1) +
  '" font-size="' +
  ((o && o.fs) || 12) +
  '" font-family="' +
  (o && o.pix ? 'Pixelify Sans, monospace' : 'IBM Plex Mono, monospace') +
  '" fill="' +
  ((o && o.c) || 'var(--muted)') +
  '"' +
  (o && o.a ? ' text-anchor="' + o.a + '"' : '') +
  (o && o.w ? ' font-weight="' + o.w + '"' : '') +
  '>' +
  s +
  '</text>'

interface Geom {
  w: number
  h: number
  pw: number
  ph: number
}
interface Axes {
  o: string
  X: (v: number) => number
  Y: (v: number) => number
}

function nice(r: readonly [number, number]): number[] {
  const span = r[1] - r[0]
  const st = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => span / s <= 6) || 1000
  const out: number[] = []
  for (let v = Math.ceil(r[0] / st) * st; v <= r[1] + 1e-9; v += st) out.push(+v.toFixed(2))
  return out
}

function axes(
  g: Geom,
  xs: readonly [number, number],
  ys: readonly [number, number],
  xlab: string,
  ylab: string,
): Axes {
  const X = (v: number) => M.L + ((v - xs[0]) / (xs[1] - xs[0])) * g.pw
  const Y = (v: number) => M.T + (1 - (v - ys[0]) / (ys[1] - ys[0])) * g.ph
  let o = ''
  nice(ys).forEach((t) => {
    o +=
      '<line x1="' +
      M.L +
      '" x2="' +
      (M.L + g.pw) +
      '" y1="' +
      Y(t).toFixed(1) +
      '" y2="' +
      Y(t).toFixed(1) +
      '" stroke="var(--soft)"/>' +
      txt(M.L - 8, Y(t) + 4, String(t), { a: 'end' })
  })
  nice(xs).forEach((t) => {
    o += txt(X(t), M.T + g.ph + 16, String(t), { a: 'middle' })
  })
  o +=
    '<rect x="' +
    M.L +
    '" y="' +
    M.T +
    '" width="' +
    g.pw +
    '" height="' +
    g.ph +
    '" fill="none" stroke="var(--edge)" stroke-width="2"/>'
  o += txt(M.L + g.pw / 2, g.h - 6, xlab, { a: 'middle', c: 'var(--ink)', fs: 13, w: 600 })
  o +=
    '<text transform="translate(14 ' +
    (M.T + g.ph / 2) +
    ') rotate(-90)" text-anchor="middle" font-size="13" font-weight="600" font-family="IBM Plex Mono, monospace" fill="var(--ink)">' +
    ylab +
    '</text>'
  return { o, X, Y }
}

interface LineData {
  xs: number[]
  ls: { l: ReturnType<LineTopic['lines']>[number]; pts: [number, number][] }[]
  ys: [number, number]
}

const reduceMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Draws the chart into `svg`. One per view; `update` redraws for the given state. */
export function startExploreChart(svg: SVGSVGElement) {
  let cache: { key: string; data: LineData | string | null } = { key: '', data: null }
  let trail: [number, number[] | number][] = []
  let ramp: RGB[] | null = null
  let drawT = 0
  let axesNow: { a: Axes; xs: [number, number]; ys?: [number, number] } | null = null
  let last: ChartState | null = null

  function frame(): Geom {
    const w = Math.max(300, svg.clientWidth || 700)
    const h = Math.max(180, svg.clientHeight || 360)
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
    return { w, h, pw: w - M.L - M.R, ph: h - M.T - M.B }
  }

  function lineData(topic: LineTopic, P: ExploreInputs): LineData {
    const key = topic.id + JSON.stringify(topic.ctl.filter((k) => k !== topic.x).map((k) => P[k]))
    if (cache.key === key) return cache.data as LineData
    const xs = sampleXs(topic)
    const ls = topic.lines(P).map((l) => ({
      l,
      pts: xs.map((x): [number, number] => [x, l.v(x)]),
    }))
    const data = { xs, ls, ys: topic.ys(P) }
    cache = { key, data }
    return data
  }

  function drawLine({ topic: t, P, sweeping, text }: ChartState) {
    const topic = t as LineTopic
    const g = frame()
    const s = EXPLORE_SPEC[topic.x]
    const d = lineData(topic, P)
    const a = axes(g, [s.min, s.max], d.ys, text.xLabel, text.yLabel)
    let o = a.o
    ;(topic.vlines || []).forEach(([v, l, c], i) => {
      const x = a.X(v)
      o +=
        '<line x1="' +
        x +
        '" x2="' +
        x +
        '" y1="' +
        M.T +
        '" y2="' +
        (M.T + g.ph) +
        '" stroke="' +
        c +
        '" stroke-dasharray="4 4" stroke-width="1.5"/>' +
        txt(x + 4, M.T + 14 + i * 14, text.vline(l, v), { c, fs: 11, w: 600 })
    })
    const ends: { y: number; lab: string; c: string; w: number }[] = []
    d.ls.forEach(({ l, pts }) => {
      let p = ''
      pts.forEach(([x, y], i) => {
        p += (i ? 'L' : 'M') + a.X(x).toFixed(1) + ' ' + a.Y(clamp(y, d.ys[0], d.ys[1])).toFixed(1)
      })
      if (l.w > 2 && topic.id !== 'rain')
        o +=
          '<path class="area" d="' +
          p +
          'L' +
          a.X(pts[pts.length - 1]![0]).toFixed(1) +
          ' ' +
          a.Y(d.ys[0]).toFixed(1) +
          'L' +
          a.X(pts[0]![0]).toFixed(1) +
          ' ' +
          a.Y(d.ys[0]).toFixed(1) +
          'Z" fill="' +
          l.c +
          '"/>'
      o +=
        '<path class="ln' +
        (l.w > 2 ? ' me' : '') +
        '" pathLength="1" d="' +
        p +
        '" fill="none" stroke="' +
        l.c +
        '" stroke-width="' +
        l.w +
        '" stroke-linejoin="round"/>'
      const lastPt = pts[pts.length - 1]!
      ends.push({
        y: a.Y(clamp(lastPt[1], d.ys[0], d.ys[1])),
        lab: text.lineLabel(l.lab),
        c: l.c,
        w: l.w,
      })
    })
    ends.sort((p, q) => p.y - q.y)
    for (let i = 1; i < ends.length; i++)
      if (ends[i]!.y - ends[i - 1]!.y < 13) ends[i]!.y = ends[i - 1]!.y + 13
    ends.forEach((e) => {
      o += txt(M.L + g.pw + 6, e.y + 4, e.lab, {
        c: e.w > 2 ? 'var(--fire)' : 'var(--muted)',
        fs: 11,
        w: e.w > 2 ? 600 : 400,
      })
    })
    // marker on every line: chunky squares, with a guide
    const mx = a.X(P[topic.x])
    o +=
      '<line x1="' +
      mx +
      '" x2="' +
      mx +
      '" y1="' +
      M.T +
      '" y2="' +
      (M.T + g.ph) +
      '" stroke="var(--ink)" stroke-width="2"/>'
    // a short trail behind the marker while sweeping
    if (sweeping) {
      const me = d.ls
        .filter((q) => q.l.w > 2)
        .map((q) => a.Y(clamp(q.l.v(P[topic.x]), d.ys[0], d.ys[1])))
      trail.push([mx, me])
      if (trail.length > 18) trail.shift()
      trail.forEach(([tx, ys], i) =>
        (ys as number[]).forEach((y) => {
          const r = 1.5 + (i / trail.length) * 3
          o +=
            '<rect x="' +
            (tx - r).toFixed(1) +
            '" y="' +
            (y - r).toFixed(1) +
            '" width="' +
            2 * r +
            '" height="' +
            2 * r +
            '" fill="var(--fire)" opacity="' +
            (0.12 + (0.5 * i) / trail.length).toFixed(2) +
            '"/>'
        }),
      )
    }
    d.ls.forEach(({ l }) => {
      const y = a.Y(clamp(l.v(P[topic.x]), d.ys[0], d.ys[1]))
      const r = l.w > 2 ? 6 : 3.5
      if (l.w > 2)
        o +=
          '<rect class="pulse" x="' +
          (mx - r).toFixed(1) +
          '" y="' +
          (y - r).toFixed(1) +
          '" width="' +
          2 * r +
          '" height="' +
          2 * r +
          '" fill="none" stroke="' +
          l.c +
          '" stroke-width="2"/>'
      o +=
        '<rect x="' +
        (mx - r).toFixed(1) +
        '" y="' +
        (y - r).toFixed(1) +
        '" width="' +
        2 * r +
        '" height="' +
        2 * r +
        '" fill="' +
        l.c +
        '" stroke="var(--edge)" stroke-width="' +
        (l.w > 2 ? 2 : 1) +
        '"/>'
    })
    svg.innerHTML = o
    axesNow = { a, xs: [s.min, s.max] }
  }

  const rampOf = (): RGB[] => ['--surface2', '--fire2', '--fire', '--c5'].map((n) => hex(cssVar(n)))
  function rampColor(t: number): string {
    ramp = ramp || rampOf()
    t = clamp(t) * 3
    const i = Math.min(2, Math.floor(t))
    const f = t - i
    const a = ramp[i]!
    const b = ramp[i + 1]!
    return 'rgb(' + a.map((v, j) => Math.round(v + (b[j]! - v) * f)).join(',') + ')'
  }

  function drawHeat({ topic: t, P, sweeping, text }: ChartState) {
    const topic = t as HeatTopic
    const g = frame()
    const sx = EXPLORE_SPEC[topic.x]
    const sy = EXPLORE_SPEC[topic.y]
    const nx = 40
    const ny = 28
    const a = axes(g, [sx.min, sx.max], [sy.min, sy.max], text.xLabel, text.yLabel)
    const key = topic.id + '|' + g.w + 'x' + g.h
    let cells: string
    if (cache.key === key) cells = cache.data as string
    else {
      cells = ''
      const cw = g.pw / nx
      const ch = g.ph / ny
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const xv = sx.min + ((i + 0.5) / nx) * (sx.max - sx.min)
          const yv = sy.min + (1 - (j + 0.5) / ny) * (sy.max - sy.min)
          const v = topic.f(xv, yv)
          const fill = topic.classes ? dangerColor(v) : rampColor(v / topic.max!)
          cells +=
            '<rect class="hc" style="--d:' +
            (i + ny - j) * 16 +
            'ms" x="' +
            (M.L + i * cw).toFixed(1) +
            '" y="' +
            (M.T + j * ch).toFixed(1) +
            '" width="' +
            (cw + 0.6).toFixed(1) +
            '" height="' +
            (ch + 0.6).toFixed(1) +
            '" fill="' +
            fill +
            '"/>'
        }
      cache = { key, data: cells }
    }
    let o = cells + a.o
    // key
    const kx = M.L + g.pw + 14
    const kw = 14
    if (topic.classes) {
      DANGER_COLORS.map((c, i) => ({ c, name: text.keyClasses[i]! }))
        .reverse()
        .forEach((c, i) => {
          const y = M.T + i * (g.ph / 5)
          o +=
            '<rect x="' +
            kx +
            '" y="' +
            y.toFixed(1) +
            '" width="' +
            kw +
            '" height="' +
            (g.ph / 5 - 2).toFixed(1) +
            '" fill="' +
            c.c +
            '" stroke="var(--edge)"/>' +
            txt(kx + kw + 4, y + g.ph / 10 + 4, c.name, { fs: 10 })
        })
    } else {
      for (let i = 0; i < 20; i++) {
        o +=
          '<rect x="' +
          kx +
          '" y="' +
          (M.T + (i * g.ph) / 20).toFixed(1) +
          '" width="' +
          kw +
          '" height="' +
          (g.ph / 20 + 0.6).toFixed(1) +
          '" fill="' +
          rampColor(1 - i / 19) +
          '"/>'
      }
      o +=
        '<rect x="' +
        kx +
        '" y="' +
        M.T +
        '" width="' +
        kw +
        '" height="' +
        g.ph +
        '" fill="none" stroke="var(--edge)"/>' +
        txt(kx + kw + 4, M.T + 10, String(topic.max) + '+', { fs: 10 }) +
        txt(kx + kw + 4, M.T + g.ph, '0', { fs: 10 })
    }
    o += txt(kx, M.T - 5, text.keyLab, { fs: 11, c: 'var(--ink)', w: 600 })
    const mx = a.X(P[topic.x])
    const my = a.Y(P[topic.y])
    o +=
      '<line x1="' +
      mx +
      '" x2="' +
      mx +
      '" y1="' +
      M.T +
      '" y2="' +
      (M.T + g.ph) +
      '" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 3"/><line x1="' +
      M.L +
      '" x2="' +
      (M.L + g.pw) +
      '" y1="' +
      my +
      '" y2="' +
      my +
      '" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 3"/>'
    if (sweeping) {
      trail.push([mx, my])
      if (trail.length > 18) trail.shift()
      trail.forEach(([tx, ty], i) => {
        const r = 2 + (i / trail.length) * 4
        o +=
          '<rect x="' +
          (tx - r).toFixed(1) +
          '" y="' +
          ((ty as number) - r).toFixed(1) +
          '" width="' +
          2 * r +
          '" height="' +
          2 * r +
          '" fill="var(--surface)" stroke="var(--edge)" opacity="' +
          (0.1 + (0.55 * i) / trail.length).toFixed(2) +
          '"/>'
      })
    }
    o +=
      '<rect class="pulse" x="' +
      (mx - 8) +
      '" y="' +
      (my - 8) +
      '" width="16" height="16" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="' +
      (mx - 8) +
      '" y="' +
      (my - 8) +
      '" width="16" height="16" fill="var(--surface)" stroke="var(--edge)" stroke-width="3"/><rect x="' +
      (mx - 3) +
      '" y="' +
      (my - 3) +
      '" width="6" height="6" fill="var(--fire)"/>'
    svg.innerHTML = o
    axesNow = { a, xs: [sx.min, sx.max], ys: [sy.min, sy.max] }
  }

  // theme changes recolour the ramp (legacy onTheme)
  const onTheme = () => {
    ramp = null
    cache.key = ''
    if (last) update(last)
  }
  const mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null
  mq?.addEventListener('change', onTheme)
  const mo = new MutationObserver(onTheme)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  // a new size redraws (legacy onResize)
  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          cache.key = ''
          if (last) update(last)
        })
      : null
  ro?.observe(svg)

  function update(s: ChartState) {
    last = s
    if (s.topic.kind === 'heat') drawHeat(s)
    else drawLine(s)
  }

  return {
    update,
    /** Forget cached lines and cells (a new topic, or inputs loaded from Season) */
    invalidate() {
      cache.key = ''
    },
    clearTrail() {
      trail = []
    },
    /** A new question draws its lines in (or wipes its squares in) once */
    drawIn() {
      if (reduceMotion()) return
      svg.classList.remove('drawin')
      void svg.getBoundingClientRect()
      svg.classList.add('drawin')
      clearTimeout(drawT)
      drawT = window.setTimeout(() => svg.classList.remove('drawin'), 1400)
    },
    /** Inputs under a pointer event, snapped to the sliders' steps (legacy `at`) */
    pointerInputs(
      e: { clientX: number; clientY: number },
      topic: Topic,
    ): Partial<Record<ExploreKey, number>> | null {
      if (!axesNow) return null
      const r = svg.getBoundingClientRect()
      const vb = svg.viewBox.baseVal
      const px = ((e.clientX - r.left) / r.width) * vb.width
      const py = ((e.clientY - r.top) / r.height) * vb.height
      const fx = clamp((px - M.L) / (vb.width - M.L - M.R))
      const sx = EXPLORE_SPEC[topic.x]
      const out: Partial<Record<ExploreKey, number>> = {
        [topic.x]: Math.round((sx.min + fx * (sx.max - sx.min)) / sx.step) * sx.step,
      }
      if (topic.kind === 'heat') {
        const fy = clamp(1 - (py - M.T) / (vb.height - M.T - M.B))
        const sy = EXPLORE_SPEC[topic.y]
        out[topic.y] = Math.round((sy.min + fy * (sy.max - sy.min)) / sy.step) * sy.step
      }
      return out
    },
    dispose() {
      clearTimeout(drawT)
      mq?.removeEventListener('change', onTheme)
      mo.disconnect()
      ro?.disconnect()
    },
  }
}

export type ExploreChart = ReturnType<typeof startExploreChart>
