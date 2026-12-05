// The timeline under the map: on Fire map, new fire area per day (bars) and the total so far (line);
// on Danger vs fires, each day's map by danger class (stacked bars, hatched where no map was
// published) over the new fire area. A day cursor and a veil over later days; click or drag to move.
// A port of the legacy `renderTl`, `seek` and their pointer handlers (legacy/index.html, EN copy
// lines 5663–5692). The bars are built once per size; playing only moves the cursor and the veil.
import { MAP_DAYS } from '../data/map-calendar.ts'
import { MSTART } from './timeline.ts'

const ND = MAP_DAYS

export interface MapTimelineData {
  /** km² newly seen each day, and the running total */
  newKm: number[]
  cumKm: number[]
  /** Danger vs fires: each day's share of the map in each danger class (null: no map that day) */
  share?: (number[] | null)[] | null
}

export interface MapTimelineCallbacks {
  /** Pointer pressed: stop playback */
  press: () => void
  /** Move the map to day `d` (fractional, as legacy seek) */
  seek: (d: number) => void
  /** Mouse hover over day `d` at a client position; null when it leaves or while scrubbing */
  hover: (d: number | null, x: number, y: number) => void
}

export interface MapTimelineRenderer {
  start: () => void
  /** Draws the bars and line once there is data, then moves the cursor to `day` */
  update: (data: MapTimelineData | null, day: number, months: string[]) => void
  dispose: () => void
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export function createMapTimeline(
  tl: SVGSVGElement,
  cb: MapTimelineCallbacks,
): MapTimelineRenderer {
  let data: MapTimelineData | null = null
  let day = 0
  let months: string[] = []
  let tlKey = ''
  let g = { L: 8, pw: 1 }
  let move: [Element, Element, Element] | null = null

  function render() {
    const w = Math.max(300, tl.clientWidth || 600)
    const H = Math.max(40, tl.clientHeight || 64)
    const L = 8
    const R = 8
    const T = 6
    const Bt = 16
    const pw = w - L - R
    const ph = H - T - Bt
    const xw = pw / ND
    const ready = !!data
    const share = data?.share ?? null
    const key = [w, H, !!share, ready, months.join()].join()
    if (key !== tlKey || !move) {
      tlKey = key
      tl.setAttribute('viewBox', '0 0 ' + w + ' ' + H)
      const newKm = data?.newKm ?? []
      const cumKm = data?.cumKm ?? []
      const maxN = Math.max(...newKm, 1)
      const maxH = Math.max(cumKm[ND - 1] || 1, 1)
      const mon = (i: number, m: number) =>
        '<text x="' +
        (L + i * xw + 3).toFixed(1) +
        '" y="' +
        (H - 3) +
        '" font-size="10.5" font-family="IBM Plex Mono, monospace" fill="var(--muted)">' +
        months[3 + m] +
        '</text>'
      let o = ''
      if (share) {
        const h1 = Math.round(ph * 0.6)
        const h2 = ph - h1 - 3
        o +=
          '<defs><pattern id="tlhatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="var(--surface2)"/><line x1="0" y1="0" x2="0" y2="4" stroke="var(--soft)" stroke-width="2"/></pattern></defs>'
        MSTART.forEach((i, m) => {
          o += mon(i, m)
        })
        share.forEach((sh, i) => {
          const x = (L + i * xw).toFixed(1)
          const ww = Math.max(1, xw + 0.3).toFixed(1)
          if (!sh) {
            o +=
              '<rect x="' +
              x +
              '" y="' +
              T +
              '" width="' +
              ww +
              '" height="' +
              h1 +
              '" fill="url(#tlhatch)"/>'
            return
          }
          let y = T + h1
          sh.forEach((v, c) => {
            const hh = v * h1
            if (hh < 0.05) return
            y -= hh
            o +=
              '<rect x="' +
              x +
              '" y="' +
              y.toFixed(2) +
              '" width="' +
              ww +
              '" height="' +
              (hh + 0.2).toFixed(2) +
              '" fill="var(--c' +
              (c + 1) +
              ')"/>'
          })
        })
        const y2 = T + h1 + 3
        newKm.forEach((n, i) => {
          if (!n) return
          const hh = Math.max(1, (n / maxN) * h2)
          o +=
            '<rect x="' +
            (L + i * xw).toFixed(1) +
            '" y="' +
            (y2 + h2 - hh).toFixed(1) +
            '" width="' +
            Math.max(1, xw - 0.6).toFixed(1) +
            '" height="' +
            hh.toFixed(1) +
            '" fill="var(--ink)" opacity=".85"/>'
        })
      } else {
        MSTART.forEach((i, m) => {
          const x = (L + i * xw).toFixed(1)
          o +=
            '<line x1="' +
            x +
            '" x2="' +
            x +
            '" y1="' +
            T +
            '" y2="' +
            (T + ph) +
            '" stroke="var(--soft)"/>' +
            mon(i, m)
        })
        newKm.forEach((n, i) => {
          if (!n) return
          const h = Math.max(2, (n / maxN) * ph)
          o +=
            '<rect x="' +
            (L + i * xw).toFixed(1) +
            '" y="' +
            (T + ph - h).toFixed(1) +
            '" width="' +
            Math.max(1, xw - 0.6).toFixed(1) +
            '" height="' +
            h.toFixed(1) +
            '" fill="var(--fire)" opacity=".95"/>'
        })
        if (cumKm.length) {
          let d = ''
          cumKm.forEach((c, i) => {
            d +=
              (i ? 'L' : 'M') +
              (L + (i + 0.5) * xw).toFixed(1) +
              ' ' +
              (T + ph - (c / maxH) * ph).toFixed(1)
          })
          o +=
            '<path d="' + d + '" fill="none" stroke="var(--ink)" stroke-width="1.5" opacity=".55"/>'
        }
      }
      o +=
        '<rect y="' +
        (T - 1) +
        '" height="' +
        (ph + 2) +
        '" fill="var(--surface)" opacity=".65"/><line y1="' +
        (T - 2) +
        '" y2="' +
        (T + ph + 2) +
        '" stroke="var(--ink)" stroke-width="2"/><rect y="' +
        (T - 4) +
        '" width="8" height="8" fill="var(--fire)" stroke="var(--edge)" stroke-width="2"/>'
      tl.innerHTML = o
      g = { L, pw }
      const n = tl.children.length
      move = [tl.children[n - 3]!, tl.children[n - 2]!, tl.children[n - 1]!]
    }
    const [veil, cur, mk] = move
    const px = (L + (day + 0.5) * xw).toFixed(1)
    const vx = L + (Math.floor(day) + 1) * xw
    veil.setAttribute('x', vx.toFixed(1))
    veil.setAttribute('width', Math.max(0, L + pw - vx).toFixed(1))
    cur.setAttribute('x1', px)
    cur.setAttribute('x2', px)
    mk.setAttribute('x', (+px - 4).toFixed(1))
  }

  const dayAt = (e: PointerEvent) => {
    const r = tl.getBoundingClientRect()
    const vb = tl.viewBox.baseVal
    const x = ((e.clientX - r.left) / r.width) * vb.width
    return clamp(((x - g.L) / g.pw) * ND - 0.5, 0, ND - 1)
  }
  let scrub = false
  const onDown = (e: PointerEvent) => {
    scrub = true
    tl.setPointerCapture?.(e.pointerId)
    cb.press()
    cb.seek(dayAt(e))
  }
  const onMove = (e: PointerEvent) => {
    if (scrub) {
      cb.seek(dayAt(e))
      cb.hover(null, 0, 0)
      return
    }
    if (e.pointerType !== 'mouse' || !data) return
    cb.hover(Math.round(dayAt(e)), e.clientX, e.clientY)
  }
  const onLeave = () => cb.hover(null, 0, 0)
  const onUp = () => {
    scrub = false
  }
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => render())

  return {
    start: () => {
      tl.addEventListener('pointerdown', onDown)
      tl.addEventListener('pointermove', onMove)
      tl.addEventListener('pointerleave', onLeave)
      tl.addEventListener('pointerup', onUp)
      tl.addEventListener('pointercancel', onUp)
      ro?.observe(tl)
    },
    update: (d, dy, ms) => {
      data = d
      day = dy
      months = ms
      render()
    },
    dispose: () => {
      tl.removeEventListener('pointerdown', onDown)
      tl.removeEventListener('pointermove', onMove)
      tl.removeEventListener('pointerleave', onLeave)
      tl.removeEventListener('pointerup', onUp)
      tl.removeEventListener('pointercancel', onUp)
      ro?.disconnect()
    },
  }
}
