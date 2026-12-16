import { useEffect, useRef, type CSSProperties } from 'react'
import { useT } from '../../i18n/index.ts'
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

function labQuestion(t: Strings, k: LabTry): Shown {
  const result = LAB_TRIES[k].result()
  const q = t.try.q[k]
  const format = k === 'time' ? t.try.ha : k === 'grass' ? t.lab.hfi : t.lab.ros
  return {
    ...q,
    result,
    format,
    now: q.now(format(result.before)),
    // keep the number and its sign on one line
    why: q.why(t.lab.percent(Math.round(result.extra * 100)).replace(' ', '\u00a0')),
  }
}

function seasonQuestion(t: Strings, k: SeasonTry): Shown {
  const result = SEASON_TRIES[k].result()
  const q = t.try.q[k]
  return {
    ...q,
    result,
    format: t.num.f1,
    now: q.now(t.num.f1(result.before), t.dangerClasses[result.extra] ?? ''),
    why: q.why(String(result.extra)),
  }
}

/** "Try it" tab: guess what would happen, then the engine works it out and the picture shows it. */
export function TryPane({ mode }: { mode: TryMode }) {
  const t = useT()
  const { tryAt, tryPick: pick, openTry, closeTry, pickTry, nextTry } = useAppStore()
  const heading = useRef<HTMLHeadingElement>(null)
  const answer = useRef<HTMLDivElement>(null)

  // the exercise borrows the season and the lab, and gives them back when the tab closes
  useEffect(() => {
    stopGrow()
    openTry()
    return closeTry
  }, [openTry, closeTry])

  // on a phone the answer opens below the fold
  useEffect(() => {
    if (pick !== null) answer.current?.scrollIntoView?.({ block: 'nearest' })
  }, [pick])

  const at = tryAt[mode]
  const total = TRY_ORDER[mode].length
  const q =
    mode === 'lab' ? labQuestion(t, TRY_ORDER.lab[at]!) : seasonQuestion(t, TRY_ORDER.season[at]!)
  const { before, after, right } = q.result
  const top = Math.max(before, after)
  const bars = [before, after].map((v, i) => ({ label: q.bars[i]!, v }))

  return (
    <div className="sec try">
      <div className="tryhead">
        <h2 ref={heading} tabIndex={-1}>
          {t.try.heading}
        </h2>
        <span className="help">{t.try.count(at + 1, total)}</span>
      </div>
      <p>{q.now}</p>
      <p className="tryask" id="tryAsk">
        {q.ask}
      </p>
      <div className="tryopts" role="group" aria-labelledby="tryAsk">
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
            {pick !== null && i === right && <small>{t.try.found}</small>}
            {pick === i && i !== right && <small>{t.try.yours}</small>}
          </button>
        ))}
      </div>
      <div role="status">
        {pick === null ? (
          <p className="help">{t.try.guess}</p>
        ) : (
          <div className="tryanswer" ref={answer}>
            <b>{pick === right ? t.try.right : t.try.wrong}</b>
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
              {mode === 'lab' ? t.try.sourceFbp : t.try.sourceFwi}
            </a>
          </div>
        )}
      </div>
      {pick !== null && (
        <div className="row">
          <button
            type="button"
            className="btn hot"
            id="tryNext"
            onClick={() => {
              nextTry(mode)
              // this button goes away, so keep keyboard focus in the exercise
              heading.current?.focus()
            }}
          >
            {at + 1 < total ? t.try.next : t.try.again}
          </button>
        </div>
      )}
      <p className="help">{t.try.note}</p>
    </div>
  )
}
