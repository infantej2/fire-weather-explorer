import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { useT } from '../../i18n/index.ts'
import type { TryStrings } from '../../i18n/try.en.ts'
import { useTryStrings } from '../../i18n/try.ts'
import type { Strings } from '../../i18n/en.ts'
import { useAppStore } from '../../store/app.ts'
import {
  LAB_TRIES,
  SEASON_TRIES,
  TRY_ORDER,
  type LabTry,
  type SeasonTry,
  type TryMode,
  type TryResult,
} from '../../store/try.ts'
import { stopGrow } from '../lab.ts'
import '../../styles/try.css'

const FBP_URL = 'https://github.com/cffdrs/cffdrs_ts'
const FWI_URL = 'https://cwfis.cfs.nrcan.gc.ca/background/summary/fwi'

/** A question's words and numbers, ready to show. */
interface Shown {
  now: string
  ask: string
  options: readonly string[]
  bars: readonly string[]
  why: string
  result: TryResult
  format: (v: number) => string
}

function labQuestion(t: Strings, w: TryStrings, k: LabTry): Shown {
  const result = LAB_TRIES[k].result()
  const q = w.q[k]
  const format = k === 'time' ? w.ha : k === 'grass' ? t.lab.hfi : t.lab.ros
  return {
    ...q,
    result,
    format,
    now: q.now(format(result.before)),
    // keep the number and its sign on one line
    why: q.why(t.lab.percent(Math.round(result.extra * 100)).replace(' ', '\u00a0')),
  }
}

function seasonQuestion(t: Strings, w: TryStrings, k: SeasonTry): Shown {
  const result = SEASON_TRIES[k].result()
  const q = w.q[k]
  return {
    ...q,
    result,
    format: t.num.f1,
    now: q.now(t.num.f1(result.before), t.dangerClasses[result.extra] ?? ''),
    why: q.why(String(result.extra)),
  }
}

/** The open question: the scene now, the guesses and, once picked, the engine's answer. */
export function TryQuestion({
  mode,
  options,
}: {
  mode: TryMode
  options?: RefObject<HTMLDivElement | null>
}) {
  const t = useT()
  const w = useTryStrings()
  const { tryAt, tryPick: pick, pickTry } = useAppStore()
  const answer = useRef<HTMLDivElement>(null)

  // on a phone the answer opens below the fold
  useEffect(() => {
    if (pick !== null) answer.current?.scrollIntoView?.({ block: 'nearest' })
  }, [pick])

  const at = tryAt[mode]
  const q =
    mode === 'lab'
      ? labQuestion(t, w, TRY_ORDER.lab[at]!)
      : seasonQuestion(t, w, TRY_ORDER.season[at]!)
  const { before, after, right } = q.result
  const top = Math.max(before, after)
  const bars = [before, after].map((v, i) => ({ label: q.bars[i]!, v }))

  return (
    <>
      <p>{q.now}</p>
      <p className="tryask" id="tryAsk">
        {q.ask}
      </p>
      <div className="tryopts" ref={options} role="group" aria-labelledby="tryAsk">
        {q.options.map((o, i) => (
          <button
            key={o}
            type="button"
            className="tryopt"
            data-try={i}
            aria-pressed={pick === i}
            aria-disabled={pick !== null}
            data-right={pick !== null && i === right ? '' : undefined}
            onClick={() => {
              stopGrow()
              pickTry(mode, i)
            }}
          >
            {o}
            {pick !== null && i === right && <small>{w.found}</small>}
            {pick === i && i !== right && <small>{w.yours}</small>}
          </button>
        ))}
      </div>
      <div role="status">
        {pick === null ? (
          <p className="help">{w.guess}</p>
        ) : (
          <div className="tryanswer" ref={answer}>
            <b>{pick === right ? w.right : w.wrong}</b>
            <dl>
              {bars.map((b, i) => (
                <div key={b.label}>
                  <dt>{b.label}</dt>
                  <dd>
                    <i data-bar={i} style={{ '--w': top ? b.v / top : 0 } as CSSProperties} />
                    <span>{q.format(b.v)}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p>{q.why}</p>
            <a href={mode === 'lab' ? FBP_URL : FWI_URL} target="_blank" rel="noopener">
              {mode === 'lab' ? w.sourceFbp : w.sourceFwi}
            </a>
          </div>
        )}
      </div>
    </>
  )
}

/** "Try it" tab: guess what would happen, then the engine works it out and the picture shows it. */
export default function TryPane({ mode }: { mode: TryMode }) {
  const w = useTryStrings()
  const { tryAt, tryPick: pick, openTry, closeTry, nextTry, startLesson } = useAppStore()
  const options = useRef<HTMLDivElement>(null)

  // the exercise borrows the season and the lab, and gives them back when the tab closes
  useEffect(() => {
    stopGrow()
    openTry()
    return closeTry
  }, [openTry, closeTry])

  const at = tryAt[mode]
  const total = TRY_ORDER[mode].length

  return (
    <div className="sec try">
      <div className="tryhead">
        <h2>{w.heading}</h2>
        <span className="help">{w.count(at + 1, total)}</span>
      </div>
      <TryQuestion mode={mode} options={options} />
      {pick !== null && (
        <div className="row">
          <button
            type="button"
            className="btn hot"
            id="tryNext"
            onClick={() => {
              nextTry(mode)
              // this button goes away, so keyboard focus moves to the new question's first answer
              options.current?.querySelector('button')?.focus()
            }}
          >
            {at + 1 < total ? w.next : w.again}
          </button>
        </div>
      )}
      <p className="help">{w.note}</p>
      <div className="row">
        <button type="button" className="btn sm" id="tryLesson" onClick={startLesson}>
          {w.lesson}
        </button>
      </div>
    </div>
  )
}
