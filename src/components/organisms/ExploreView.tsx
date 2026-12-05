import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { EXPLORE_SPEC, topicById } from '../../engine/explore.ts'
import { useT } from '../../i18n/index.ts'
import { useExploreT } from '../../i18n/explore.ts'
import { startExploreChart, type ExploreChart } from '../../renderers/explore.ts'
import { useAppStore } from '../../store/app.ts'
import { chartText, readout } from '../explore.ts'

const reduce = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs the x input from its lowest to highest value, then puts it back (legacy exSweep). */
function useSweep(onFrame: () => void) {
  const sweeping = useAppStore((s) => s.exSweeping)
  const frame = useRef(onFrame)
  useLayoutEffect(() => {
    frame.current = onFrame
  })
  useEffect(() => {
    if (!sweeping) return
    const st = useAppStore.getState()
    const k = topicById(st.exTopic).x
    const s = EXPLORE_SPEC[k]
    const keep = st.exInputs[k]
    const t0 = performance.now()
    const dur = reduce() ? 1500 : 4000
    let id = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur)
      const v = t < 1 ? Math.round((s.min + (s.max - s.min) * t) / s.step) * s.step : keep
      if (t >= 1) useAppStore.setState({ exSweeping: false })
      useAppStore.getState().setExInputs({ [k]: v }, false)
      frame.current()
      if (t < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [sweeping])
}

/** What drives what's stage: the live chart, its readout and sentences. Loads on demand. */
export default function ExploreView({ hidden }: { hidden: boolean }) {
  const t = useT()
  const ex = useExploreT()
  const topicId = useAppStore((s) => s.exTopic)
  const P = useAppStore((s) => s.exInputs)
  const picks = useAppStore((s) => s.exPicks)
  const sweeping = useAppStore((s) => s.exSweeping)
  const setExInputs = useAppStore((s) => s.setExInputs)
  const topic = topicById(topicId)
  const svg = useRef<SVGSVGElement>(null)
  const chart = useRef<ExploreChart | null>(null)
  const [tick, setTick] = useState(0)

  const draw = useCallback(() => {
    const st = useAppStore.getState()
    if (st.mode !== 'explore' || !chart.current) return
    const tp = topicById(st.exTopic)
    chart.current.update({
      topic: tp,
      P: st.exInputs,
      sweeping: st.exSweeping,
      text: chartText(tp, ex, t),
    })
  }, [ex, t])

  useLayoutEffect(() => {
    const c = startExploreChart(svg.current!)
    chart.current = c
    return () => {
      c.dispose()
      chart.current = null
    }
  }, [])

  // a new pick (and the first visit) starts the chart over and replays its draw-in
  useLayoutEffect(() => {
    const c = chart.current
    if (!c) return
    c.invalidate()
    c.clearTrail()
    draw()
    c.drawIn()
  }, [picks, draw])

  // stopping a sweep drops the trail without redrawing, as legacy stopSweep
  useEffect(() => {
    if (!sweeping) chart.current?.clearTrail()
  }, [sweeping])

  useSweep(() => setTick((n) => n + 1))

  // redraw when the inputs, the language or the mode change, and on each sweep frame
  const mode = useAppStore((s) => s.mode)
  useLayoutEffect(() => {
    draw()
  }, [P, topicId, mode, tick, draw])

  const down = useRef(false)
  const at = (e: React.PointerEvent) => {
    const c = chart.current
    if (!c) return
    const p = c.pointerInputs(e, topic)
    if (p) setExInputs(p, false)
  }

  const { r, ins } = readout(topic, ex, t, P)
  return (
    <div className="view" id="exploreView" hidden={hidden}>
      <svg
        id="exChart"
        ref={svg}
        role="img"
        aria-label={ex.chartLabel}
        onPointerDown={(e) => {
          useAppStore.getState().setExSweeping(false)
          down.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          at(e)
        }}
        onPointerMove={(e) => {
          if (down.current) at(e)
        }}
        onPointerUp={() => {
          down.current = false
        }}
        onPointerCancel={() => {
          down.current = false
        }}
      />
      <div className="exfoot">
        <div className="exread" id="exRead">
          <small>{ex.topics[topic.id].readSub || ex.result}</small>
          <span>{r[0]}</span>
          <b>{r[1]}</b>
        </div>
        <div className="exins" id="exIns" aria-live="polite">
          {ins.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </div>
      </div>
    </div>
  )
}

/** The stage bar's title in What drives what: the question shown. */
export function ExploreTitle() {
  const ex = useExploreT()
  return <>{ex.topics[useAppStore((s) => s.exTopic)].q}</>
}

/** The stage bar's subtitle in What drives what. */
export function ExploreSub() {
  const ex = useExploreT()
  return <>{ex.topics[useAppStore((s) => s.exTopic)].s}</>
}

/** The stage bar's Sweep button, shown when the panel is closed (legacy #exQuick). */
export function ExploreQuick() {
  const ex = useExploreT()
  const sweeping = useAppStore((s) => s.exSweeping)
  const setSweeping = useAppStore((s) => s.setExSweeping)
  return (
    <span className="quick exquick" id="exQuick">
      <button className="btn sm hot" id="qSweep" onClick={() => setSweeping(!sweeping)}>
        {sweeping ? ex.stop : ex.sweep}
      </button>
    </span>
  )
}
