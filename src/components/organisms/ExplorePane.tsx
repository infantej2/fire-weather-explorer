import type { CSSProperties } from 'react'
import {
  EXPLORE_SPEC,
  FUEL_TYPES,
  TOPICS,
  inputsFromDay,
  topicById,
  DAMP,
  type ExploreControl,
  type FuelType,
} from '../../engine/explore.ts'
import { dayLabel, useT } from '../../i18n/index.ts'
import { useExploreT } from '../../i18n/explore.ts'
import { useAppStore } from '../../store/app.ts'

/** The filled part of a range track, from the value it shows (as RangeControl). */
function fill(v: number, min: number, max: number, step: number) {
  const shown = Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step))
  return (((shown - min) / (max - min || 1)) * 100).toFixed(1) + '%'
}

/** One control of the experiment (legacy ctlHtml): a slider, or the fuel picker. */
function Control({ k }: { k: ExploreControl }) {
  const t = useT()
  const ex = useExploreT()
  const topic = topicById(useAppStore((s) => s.exTopic))
  const P = useAppStore((s) => s.exInputs)
  const setExInputs = useAppStore((s) => s.setExInputs)
  if (k === 'fuel')
    return (
      <div className="ctl">
        <label htmlFor="ex_fuel">{ex.fuelLabel}</label>
        <select
          id="ex_fuel"
          value={P.fuel}
          onChange={(e) => setExInputs({ fuel: e.currentTarget.value as FuelType })}
        >
          {FUEL_TYPES.map((f) => (
            <option key={f} value={f}>
              {t.lab.fuels[f]}
            </option>
          ))}
        </select>
      </div>
    )
  const s = EXPLORE_SPEC[k]
  const sp = ex.spec[k]
  const isY = topic.kind === 'heat' && k === topic.y
  return (
    <div className={'ctl' + (k === topic.x ? ' isx' : '')}>
      <label htmlFor={'ex_' + k}>
        {sp.label +
          (topic.id === 'rain' && k !== 'rain' ? ex.dayBefore : '') +
          (isY ? ex.upSide : '')}{' '}
        <output id={'exo_' + k}>{sp.fmt(P[k])}</output>
      </label>
      <input
        id={'ex_' + k}
        type="range"
        min={s.min}
        max={s.max}
        step={s.step}
        value={P[k]}
        style={{ '--p': fill(P[k], s.min, s.max, s.step) } as CSSProperties}
        onChange={(e) => setExInputs({ [k]: +e.currentTarget.value })}
      />
    </div>
  )
}

/** What drives what's Experiments tab: questions, controls, Sweep and Season values. Loads on demand. */
export default function ExplorePane() {
  const t = useT()
  const ex = useExploreT()
  const s = useAppStore()
  const topic = topicById(s.exTopic)
  const load = () => {
    const c = s.codes[s.sel]
    const w = s.days[s.sel]
    if (!c || !w) return
    s.setExInputs(inputsFromDay(s.exInputs, c, w))
  }
  return (
    <>
      <div className="sec">
        <h2>{ex.pane.pick}</h2>
        <div className="qlist" id="exList">
          {TOPICS.map((tp, i) => (
            <button
              key={tp.id}
              className="qbtn"
              data-q={tp.id}
              aria-pressed={tp.id === s.exTopic}
              onClick={() => s.pickExTopic(tp.id)}
            >
              <span className="n">{i + 1}</span>
              <span>
                {ex.topics[tp.id].q}
                <small>{ex.topics[tp.id].s}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="sec">
        <h2>{ex.pane.try}</h2>
        <div id="exCtls" className="exctls" key={s.exTopic + ':' + s.exPicks}>
          {topic.ctl.map((k) => (
            <Control key={k} k={k} />
          ))}
        </div>
        <div className="row">
          <button
            className="btn sm hot"
            id="exSweep"
            aria-label={ex.sweepAria(ex.spec[topic.x].label)}
            onClick={() => s.setExSweeping(!s.exSweeping)}
          >
            {s.exSweeping ? ex.stop : ex.sweep}
          </button>
          <button className="btn sm" id="exLoad" onClick={load}>
            {ex.load(dayLabel(t, s.year, s.sel))}
          </button>
        </div>
        <p className="help" id="exHint">
          {topic.id === 'rain' ? ex.topics.rain.hint(DAMP) : ex.topics[topic.id].hint}
        </p>
      </div>
      <div className="sec">
        <p className="help">{ex.pane.help}</p>
      </div>
    </>
  )
}
