import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useT } from '../../i18n/index.ts'
import type { HillsideRenderer } from '../../renderers/hillside.ts'
import { useAppStore } from '../../store/app.ts'
import { effective, isLabCustom } from '../../store/lab.ts'
import { isDayEdited } from '../../store/season.ts'
import { labReadout, setElapsed, shownFire, toggleGrow, useLabFire, useLabHost } from '../lab.ts'
import { reduceMotion } from '../season.ts'
import { useFlash } from '../useFlash.ts'

/** Gap between the quick bar and the outputs under it, px (legacy). */
const QUICK_GAP = 18

function Out({
  term,
  small,
  id,
  value,
}: {
  term?: string
  small: string
  id: string
  value: string
}) {
  const ref = useFlash<HTMLElement>(value)
  return (
    <div className="hud" data-term={term}>
      <small>{small}</small>
      <b id={id} ref={ref}>
        {value}
      </b>
    </div>
  )
}

/**
 * Fire lab's stage: the voxel hillside (three.js, loaded the first time the lab opens), the
 * outputs, and the quick controls shown when the panel is closed.
 */
export function LabView({ hidden }: { hidden: boolean }) {
  const t = useT()
  const h = useLabHost()
  const { res, E } = useLabFire(h)
  const growing = useAppStore((s) => s.growing)
  const edited = useAppStore((s) => isDayEdited(s, s.sel) || isLabCustom(s))
  const ws = effective(h, 'ws')
  const out = labReadout(t, h, res, E)

  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<HillsideRenderer | null>(null)
  const hiddenRef = useRef(hidden)
  const [noGl, setNoGl] = useState<'gl' | 'lib' | null>(null)
  // the lab has been shown at least once (state adjusted during render, as React recommends)
  const [opened, setOpened] = useState(!hidden)
  if (!hidden && !opened) setOpened(true)
  useEffect(() => {
    hiddenRef.current = hidden
  }, [hidden])

  // three.js loads the first time the lab is shown, so it stays out of the first-load bundle
  useEffect(() => {
    if (!opened) return
    let gone = false
    import('../../renderers/hillside.ts').then(
      ({ createHillside }) => {
        const cv = canvas.current
        if (gone || !cv) return
        try {
          scene.current = createHillside(cv, {
            isHidden: () => hiddenRef.current,
            reduce: reduceMotion,
          })
        } catch {
          setNoGl('gl')
          return
        }
        const s = useAppStore.getState()
        scene.current.update({ ...shownFire(s), setup: s.lab, ws: effective(s, 'ws') })
        if (!hiddenRef.current) scene.current.start()
      },
      () => {
        if (!gone) setNoGl('lib')
      },
    )
    return () => {
      gone = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [opened])

  useEffect(() => {
    scene.current?.update({ res, E, setup: h.lab, ws })
  }, [res, E, h.lab, ws])

  useEffect(() => {
    if (!hidden) scene.current?.start()
  }, [hidden])

  // the quick bar sits just above the outputs, however tall they wrap (legacy syncUI)
  const labout = useRef<HTMLDivElement>(null)
  const quick = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const lo = labout.current
    const q = quick.current
    if (!lo || !q || typeof ResizeObserver === 'undefined') return
    const place = () => {
      if (lo.offsetHeight) q.style.bottom = lo.offsetHeight + QUICK_GAP + 'px'
    }
    const ro = new ResizeObserver(place)
    ro.observe(lo)
    return () => ro.disconnect()
  }, [])

  const p = (((h.lab.et - 1) / 119) * 100).toFixed(1) + '%'
  return (
    <div className="view" id="labView" hidden={hidden}>
      <canvas
        id="labCanvas"
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={t.lab.canvasLabel}
        aria-description={t.lab.canvasKeys}
      />
      <div className="hud tl">
        <small>{t.lab.clockSmall}</small>
        <span id="labClock">{out.clock}</span>
      </div>
      <div className="hud firetag labtag">
        <small>{t.lab.tagSmall}</small>
        <span id="labTagT">{edited ? t.lab.tagEdited : t.lab.tagDay}</span>
      </div>
      <div className="hud tr">
        <small>{t.lab.scaleSmall}</small>
        <span id="labScale">{out.scale}</span>
      </div>
      <div className="labout" ref={labout}>
        <Out term="ros" small={t.lab.out.ros} id="oRos" value={out.ros} />
        <Out term="hfi" small={t.lab.out.hfi} id="oHfi" value={out.hfi} />
        <Out term="ftype" small={t.lab.out.ft} id="oFt" value={out.ft} />
        <Out small={t.lab.out.size} id="oSize" value={out.size} />
      </div>
      <div className="quick" id="labQuick" ref={quick}>
        <label htmlFor="qEt">
          <span className="ql">{t.lab.clockSmall}</span>{' '}
          <output id="qEto">{t.lab.minutes(h.lab.et)}</output>
        </label>
        <input
          id="qEt"
          // its visible label word is hidden below 1000 px, so name it directly (chunk 10)
          aria-label={t.lab.clockSmall}
          type="range"
          min={1}
          max={120}
          step={1}
          value={h.lab.et}
          style={{ '--p': p } as CSSProperties}
          onChange={(e) => setElapsed(+e.currentTarget.value)}
        />
        <button className="btn sm hot" id="qGrow" onClick={toggleGrow}>
          {growing ? t.lab.pause : t.lab.grow}
        </button>
      </div>
      <p className="nogl" id="noGl" hidden={!noGl}>
        {noGl === 'lib' ? t.lab.noLib : t.lab.noGl}
      </p>
    </div>
  )
}
