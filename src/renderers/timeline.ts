// Season timeline: the SVG chart of one code across the season and the daily weather strip.
// Ported from the legacy renderChart, renderStrip, drawIn, geom, xOf and idxAt
// (legacy/index.html, EN copy lines 4278–4330) and the chart's pointer handling (4369–4386).
import { SEASON_DAYS, type DayCodes, type DayWeather } from '../engine/index.ts'

export type ChartMetric = 'fwi' | 'ffmc' | 'dmc' | 'dc' | 'isi' | 'bui'

/** Text the timeline draws, in the page's language. */
export interface TimelineLabels {
  /** Month abbreviations, January first */
  months: readonly string[]
  /** Short name of each metric */
  metric: Record<ChartMetric, string>
  notStarted: string
  fireStarts: string
  /** Room on the right the fire label needs before it flips to the left, px */
  fireLabelRoom: number
  rows: Record<'T' | 'H' | 'W' | 'R', string>
  rowsShort: Record<'T' | 'H' | 'W' | 'R', string>
}

export interface TimelineState {
  days: readonly DayWeather[]
  codes: readonly DayCodes[]
  ghost: readonly DayCodes[] | null
  /** FWI2025 in the late afternoon, drawn over the FWI line, or null */
  second?: readonly (number | null)[] | null
  startDay: number
  sel: number
  metric: ChartMetric
  /** The day and label of the real fire's start, for real seasons */
  fire: { day: number; label: string } | null
  labels: TimelineLabels
  /** performance.now() when the season loaded: the line draws in during the first second */
  loadedAt: number
  painting: boolean
}

export interface Geom {
  w: number
  L: number
  R: number
}

const N = SEASON_DAYS
/** First season day of each month, April to September. */
export const MSTART = [0, 30, 61, 91, 122, 153]
const MONO = 'IBM Plex Mono, monospace'

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

export const geom = (clientWidth: number): Geom => ({
  w: Math.max(320, clientWidth || 960),
  L: 58,
  R: 10,
})
export const xOf = (g: Geom, i: number): number => g.L + ((i + 0.5) / N) * (g.w - g.L - g.R)

/** Season day under a pointer at `clientX` over an SVG drawn with geometry `g`. */
export function idxAt(g: Geom, rect: { left: number; width: number }, clientX: number): number {
  const x = ((clientX - rect.left) / rect.width) * g.w
  return Math.max(0, Math.min(N - 1, Math.floor(((x - g.L) / (g.w - g.L - g.R)) * N)))
}

/** Inner SVG markup of the chart, exactly as the legacy app built it. */
export function chartMarkup(s: TimelineState, g: Geom, H: number): string {
  const { codes, ghost, metric, startDay, sel, labels } = s
  const T = 8
  const B = 20
  const second = metric === 'fwi' ? s.second : null
  const live = (c: DayCodes) => !c.pre
  const vals = codes
    .filter(live)
    .map((c) => c[metric])
    .concat(ghost ? ghost.filter(live).map((c) => c[metric]) : [])
    .concat(second?.map((v) => v ?? 0) ?? [])
    .concat([metric === 'ffmc' ? 85 : 0])
  let max = Math.max(...vals)
  max =
    metric === 'fwi'
      ? Math.max(35, Math.ceil(max / 5) * 5)
      : metric === 'ffmc'
        ? 100
        : Math.max(10, Math.ceil((max * 1.1) / 10) * 10)
  const min = metric === 'ffmc' ? Math.min(60, Math.floor(Math.min(...vals) / 5) * 5) : 0
  const y = (v: number) => T + (H - T - B) * (1 - (v - min) / (max - min))
  let o = ''
  if (metric === 'fwi')
    (
      [
        [0, 5, '--c1'],
        [5, 10, '--c2'],
        [10, 20, '--c3'],
        [20, 30, '--c4'],
        [30, max, '--c5'],
      ] as const
    ).forEach((b) => {
      o += `<rect x="${g.L}" y="${y(b[1]).toFixed(1)}" width="${g.w - g.L - g.R}" height="${(y(b[0]) - y(b[1])).toFixed(1)}" fill="var(${b[2]})" opacity=".16"/>`
    })
  const ticks = metric === 'fwi' ? [0, 10, 20, 30] : [min, Math.round((min + max) / 2), max]
  ticks.forEach((t) => {
    o += `<line x1="${g.L}" x2="${g.w - g.R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="var(--soft)"/><text x="${g.L - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" font-size="11" font-family="${MONO}" fill="var(--muted)">${t}</text>`
  })
  MSTART.forEach((i, m) => {
    const x = xOf(g, i - 0.5)
    o += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${T}" y2="${H - B + 4}" stroke="var(--soft)"/><text x="${(x + 3).toFixed(1)}" y="${H - 5}" font-size="11" font-family="${MONO}" fill="var(--muted)">${esc(labels.months[3 + m] ?? '')}</text>`
  })
  if (startDay > 0) {
    const x1 = xOf(g, Math.min(startDay, N) - 0.5)
    o += `<rect x="${g.L}" y="${T}" width="${(x1 - g.L).toFixed(1)}" height="${H - T - B}" fill="url(#hatch)"/>`
    if (x1 - g.L > 70)
      o += `<text x="${(g.L + (x1 - g.L) / 2).toFixed(1)}" y="${T + (H - T - B) / 2 + 4}" text-anchor="middle" font-size="11" font-family="${MONO}" fill="var(--muted)">${esc(labels.notStarted)}</text>`
  }
  const narrow = g.w < 620 || H < 100
  if (!narrow)
    o += `<text x="${g.L + 4}" y="${T + 11}" font-size="12" font-family="Pixelify Sans, monospace" fill="var(--muted)">${esc(labels.metric[metric])}</text>`
  if (ghost)
    o += `<polyline points="${ghost
      .map((c, i) => (c.pre ? null : xOf(g, i).toFixed(1) + ',' + y(c[metric]).toFixed(1)))
      .filter(Boolean)
      .join(' ')}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4"/>`
  // the day the real fire started, for real seasons
  if (s.fire) {
    const fx = xOf(g, s.fire.day)
    const right = fx > g.w - labels.fireLabelRoom
    o += `<line x1="${fx.toFixed(1)}" x2="${fx.toFixed(1)}" y1="${T}" y2="${H - B}" stroke="var(--fire)" stroke-width="2" stroke-dasharray="3 3"/>`
    o += `<rect x="${fx - 4}" y="${T}" width="8" height="8" fill="var(--fire)"/>`
    o += `<text x="${(right ? fx - 8 : fx + 8).toFixed(1)}" y="${T + 8}" text-anchor="${right ? 'end' : 'start'}" font-size="11" font-weight="600" font-family="${MONO}" fill="var(--fire)">${esc(narrow ? labels.fireStarts : s.fire.label)}</text>`
  }
  // stepped line for the pixel look
  let d = ''
  let first = true
  codes.forEach((c, i) => {
    if (c.pre) return
    const x0 = xOf(g, i - 0.5)
    const x1 = xOf(g, i + 0.5)
    const yy = y(c[metric]).toFixed(1)
    d += (first ? 'M' : 'L') + x0.toFixed(1) + ' ' + yy + 'L' + x1.toFixed(1) + ' ' + yy
    first = false
  })
  o += `<path class="sline" d="${d}" fill="none" stroke="var(--ink)" stroke-width="2"/>`
  if (second) {
    let e = ''
    second.forEach((v, i) => {
      if (v === null) return
      const yy = y(v).toFixed(1)
      const go = i && second[i - 1] != null ? 'L' : 'M'
      e += `${go}${xOf(g, i - 0.5).toFixed(1)} ${yy}L${xOf(g, i + 0.5).toFixed(1)} ${yy}`
    })
    o += `<path class="second" d="${e}" fill="none" stroke="var(--water)" stroke-width="2"/>`
  }
  const px = xOf(g, sel)
  const w = (g.w - g.L - g.R) / N
  o += `<rect x="${(px - w / 2).toFixed(1)}" y="${T}" width="${w.toFixed(1)}" height="${H - T - B}" fill="var(--fire)" opacity=".18"/>`
  const cs = codes[sel]
  if (cs && !cs.pre)
    o += `<rect x="${px - 4}" y="${(y(cs[metric]) - 4).toFixed(1)}" width="8" height="8" fill="var(--fire)" stroke="var(--edge)" stroke-width="2"/>`
  return (
    '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--surface2)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--soft)" stroke-width="2"/></pattern></defs>' +
    o
  )
}

/** Inner SVG markup of the weather strip. */
export function stripMarkup(s: TimelineState, g: Geom, H: number): string {
  const rows = [
    { k: 'T', max: 40, c: 'var(--fire)', inv: false },
    { k: 'H', max: 100, c: 'var(--fire2)', inv: true },
    { k: 'W', max: 60, c: 'var(--muted)', inv: false },
    { k: 'R', max: 25, c: 'var(--water)', inv: false },
  ] as const
  const rh = (H - 6) / 4
  const w = (g.w - g.L - g.R) / N
  let o = ''
  rows.forEach((row, ri) => {
    const y0 = ri * rh + 3
    const lab = rh < 12 ? s.labels.rowsShort[row.k] : s.labels.rows[row.k]
    o += `<text x="${g.L - 6}" y="${(y0 + rh - (rh < 12 ? 1 : 4)).toFixed(1)}" text-anchor="end" font-size="${rh < 12 ? 8 : 10}" font-family="${MONO}" fill="var(--muted)">${esc(lab)}</text>`
    s.days.forEach((d, i) => {
      const v = row.inv ? 100 - d[row.k] : Math.max(0, d[row.k])
      const hh = Math.round(clamp(v / row.max) * (rh - 3))
      if (hh > 0)
        o += `<rect x="${(xOf(g, i) - w * 0.38).toFixed(1)}" y="${y0 + rh - 1 - hh}" width="${(w * 0.76).toFixed(1)}" height="${hh}" fill="${row.c}" opacity="${i === s.sel ? 1 : 0.62}"/>`
    })
  })
  const px = xOf(g, s.sel)
  o += `<rect x="${(px - w / 2).toFixed(1)}" y="1" width="${w.toFixed(1)}" height="${H - 2}" fill="none" stroke="var(--fire)" stroke-width="2"/>`
  return o
}

/** Escapes text for SVG markup. */
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')

export interface TimelineCallbacks {
  /** A day was picked by click or drag without a brush. */
  select: (i: number) => void
  /** A press with a brush started: begin an edit. */
  paintStart: () => void
  /** The brush passed over day `i`. */
  paint: (i: number) => void
  /** Pointer pressed on the timeline: stop playback. */
  press: () => void
  /** Mouse hover over day `i` of one of the two SVGs, at a client position; null when it leaves. */
  hover: (which: 'chart' | 'strip', i: number | null, x: number, y: number) => void
  reduce: boolean
}

export interface TimelineRenderer {
  start: () => void
  update: (s: TimelineState) => void
  dispose: () => void
}

export function createTimeline(
  chart: SVGSVGElement,
  strip: SVGSVGElement,
  cb: TimelineCallbacks,
): TimelineRenderer {
  let state: TimelineState | null = null
  const off: (() => void)[] = []

  function drawIn() {
    const el = chart.querySelector<SVGPathElement>('.sline')
    const k = performance.now() - (state?.loadedAt ?? 0)
    if (!el || cb.reduce || k > 1000 || typeof el.getTotalLength !== 'function') return
    const L = Math.ceil(el.getTotalLength())
    el.style.setProperty('--len', String(L))
    el.style.strokeDasharray = String(L)
    el.classList.add('drawin')
    el.style.animationDelay = -k + 'ms'
  }

  function renderChart() {
    if (!state) return
    const g = geom(chart.clientWidth)
    const H = Math.max(60, chart.clientHeight || 118)
    chart.setAttribute('viewBox', `0 0 ${g.w} ${H}`)
    chart.innerHTML = chartMarkup(state, g, H)
    drawIn()
  }
  function renderStrip() {
    if (!state) return
    const g = geom(strip.clientWidth)
    const H = Math.max(40, strip.clientHeight || 66)
    strip.setAttribute('viewBox', `0 0 ${g.w} ${H}`)
    strip.innerHTML = stripMarkup(state, g, H)
  }

  function hoverLine(svg: SVGSVGElement, i: number) {
    const g = geom(svg.clientWidth)
    const x = String(xOf(g, i))
    let l = svg.querySelector('.hov')
    if (!l) {
      l = document.createElementNS('http://www.w3.org/2000/svg', 'line')
      l.setAttribute('class', 'hov')
      l.setAttribute('stroke', 'var(--ink)')
      l.setAttribute('stroke-width', '1')
      l.setAttribute('stroke-dasharray', '2 2')
      l.setAttribute('pointer-events', 'none')
      svg.appendChild(l)
    }
    l.setAttribute('x1', x)
    l.setAttribute('x2', x)
    l.setAttribute('y1', '2')
    l.setAttribute('y2', String(svg.viewBox.baseVal.height - 2))
  }

  function wire(svg: SVGSVGElement, which: 'chart' | 'strip') {
    let down = false
    const at = (e: PointerEvent) => {
      const i = idxAt(geom(svg.clientWidth), svg.getBoundingClientRect(), e.clientX)
      if (state?.painting) cb.paint(i)
      else if (i !== state?.sel) cb.select(i)
    }
    const onDown = (e: PointerEvent) => {
      down = true
      svg.setPointerCapture?.(e.pointerId)
      cb.press()
      if (state?.painting) cb.paintStart()
      at(e)
    }
    const onMove = (e: PointerEvent) => {
      if (down) return at(e)
      if (e.pointerType !== 'mouse') return
      const i = idxAt(geom(svg.clientWidth), svg.getBoundingClientRect(), e.clientX)
      hoverLine(svg, i)
      cb.hover(which, i, e.clientX, e.clientY)
    }
    const onLeave = () => {
      cb.hover(which, null, 0, 0)
      svg.querySelector('.hov')?.remove()
    }
    const onUp = () => {
      down = false
    }
    svg.addEventListener('pointerdown', onDown)
    svg.addEventListener('pointermove', onMove)
    svg.addEventListener('pointerleave', onLeave)
    svg.addEventListener('pointerup', onUp)
    svg.addEventListener('pointercancel', onUp)
    off.push(() => {
      svg.removeEventListener('pointerdown', onDown)
      svg.removeEventListener('pointermove', onMove)
      svg.removeEventListener('pointerleave', onLeave)
      svg.removeEventListener('pointerup', onUp)
      svg.removeEventListener('pointercancel', onUp)
    })
  }

  const ro =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          renderChart()
          renderStrip()
        })

  return {
    start: () => {
      wire(chart, 'chart')
      wire(strip, 'strip')
      ro?.observe(chart)
    },
    update: (s) => {
      state = s
      chart.classList.toggle('painting', s.painting)
      strip.classList.toggle('painting', s.painting)
      renderChart()
      renderStrip()
    },
    dispose: () => {
      off.forEach((f) => f())
      off.length = 0
      ro?.disconnect()
    },
  }
}
