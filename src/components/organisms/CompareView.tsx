import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { REAL_SEASONS } from '../../data/index.ts'
import { loadHourly } from '../../data/hourly/index.ts'
import {
  COMPARE_HOUR,
  compareSeason,
  DAY_START_HOUR,
  type CompareDay,
  type HourlyColumns,
} from '../../engine/compare.ts'
import { SEASON_DAYS } from '../../engine/index.ts'
import { useCompareStrings } from '../../i18n/compare.ts'
import { dayLabel, useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { START_SOURCE } from '../../store/season.ts'
import { CLOSE, pickDays, rainAfterReading } from '../compare.ts'
import '../../styles/compare.css'

const CODE_URL = 'https://github.com/nrcan-cfs-fire/cffdrs-ng'

/** Width and height of an element, kept up to date. */
function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    read()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, ...size }
}

/** One day, hour by hour: FWI2025 as a line, the older FWI as one level, and the rain. */
function DayChart({ day, older, label }: { day: CompareDay; older: number; label: string }) {
  const c = useCompareStrings()
  const t = useT()
  const { ref, w: width, h: height } = useSize()
  const w = Math.max(260, width)
  const h = Math.max(170, height)
  const L = 34
  const R = 10
  const T = 24
  const B = 24
  const narrow = w < 560
  const top = Math.max(35, Math.ceil(Math.max(older, ...day.hours.map((x) => x.fwi)) / 5) * 5)
  const cell = (w - L - R) / 24
  const x = (hour: number) => L + (hour - DAY_START_HOUR + 0.5) * cell
  const y = (v: number) => T + (h - T - B) * (1 - v / top)
  // sunset and the next sunrise, in hours past midnight; the chart ends at 04:00
  const dark = Math.min(x(day.sunset), w - R)
  const peakHour = day.peakHour < DAY_START_HOUR ? day.peakHour + 24 : day.peakHour
  const box = 5
  const at = x(COMPARE_HOUR)
  // the label of the older FWI goes where the line is not: above it, or below near the top
  const oldY = y(older)
  return (
    <div className="cmpchart" ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        <rect x={dark} y={T - 18} width={w - R - dark} height={h - T - B + 18} className="dark" />
        <text x={w - R - 6} y={T - 5} textAnchor="end">
          {c.night}
        </text>
        {[0, 10, 20, 30, 40, 50, 60, 80, 100]
          .filter((v) => v <= top)
          .map((v) => (
            <g key={v}>
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className="grid" />
              <text x={L - 6} y={y(v) + 4} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
        {day.hours.map(({ hour, rain }) => {
          const px = Math.min(1, rain / 8) * (h - T - B)
          return rain > 0 ? (
            <rect
              key={hour}
              x={x(hour) - cell * 0.36}
              y={h - B - px}
              width={cell * 0.72}
              height={Math.max(2, px)}
              className="rain"
            />
          ) : null
        })}
        {day.hours
          .filter((_, i) => i % (narrow ? 6 : 3) === 0)
          .map(({ hour }) => (
            <text key={hour} x={x(hour)} y={h - 7} textAnchor="middle">
              {c.clock(hour)}
            </text>
          ))}
        <line x1={at} x2={at} y1={T - 4} y2={h - B} className="at" />
        <text x={at} y={T - 9} textAnchor="middle" className="strong">
          {c.compareAt}
        </text>
        <line x1={L} x2={w - R} y1={oldY} y2={oldY} className="old" />
        <text x={L + 6} y={oldY < T + 18 ? oldY + 16 : oldY - 7} className="strong">
          {c.olderLine(t.num.f1(older))}
        </text>
        <polyline
          points={day.hours.map((v) => `${x(v.hour).toFixed(1)},${y(v.fwi).toFixed(1)}`).join(' ')}
          className="new"
        />
        <rect
          x={x(peakHour) - box}
          y={y(day.peak) - box}
          width={box * 2}
          height={box * 2}
          className="peak"
        />
        <rect x={at - box} y={oldY - box} width={box * 2} height={box * 2} className="oldat" />
        {day.late !== null && (
          <rect
            x={at - box}
            y={y(day.late) - box}
            width={box * 2}
            height={box * 2}
            className="newat"
          />
        )}
      </svg>
    </div>
  )
}

function Message({ children }: { children: ReactNode }) {
  return (
    <div className="view cmp" id="compareView">
      <div className="cmpmsg" role="status">
        {children}
      </div>
    </div>
  )
}

/** Season's second view (#48): the older FWI beside FWI2025 on the same day. */
export default function CompareView() {
  const c = useCompareStrings()
  const t = useT()
  const { source, orig, year, site, sel, live, select, loadSource, setCompareLine } = useAppStore()
  const real = source.kind === 'real' ? source.id : null
  const bundled = real !== null && real in REAL_SEASONS
  const [attempt, setAttempt] = useState(0)
  const [file, setFile] = useState<{ id: string; hourly: HourlyColumns | null } | null>(null)

  useEffect(() => {
    if (!bundled) return
    let on = true
    loadHourly(real).then(
      (hourly) => on && setFile({ id: real, hourly }),
      () => on && setFile({ id: real, hourly: null }),
    )
    return () => {
      on = false
    }
  }, [real, bundled, attempt])

  const hourly = !real
    ? null
    : bundled
      ? file?.id === real
        ? file.hourly
        : undefined
      : live[real]?.hourly
  // the season as loaded: the edits change one reading a day, which FWI2025 can't use
  const codes = orig.codes
  const first = codes.findIndex((d) => !d.pre)
  const startDay = first < 0 ? SEASON_DAYS : first
  const days = useMemo(
    () => (hourly ? compareSeason(hourly, site, year, startDay) : null),
    [hourly, site, year, startDay],
  )
  const picks = useMemo(() => (days ? pickDays(days, codes) : null), [days, codes])

  useEffect(() => {
    setCompareLine(days ? days.map((d) => d?.late ?? null) : null)
    return () => setCompareLine(null)
  }, [days, setCompareLine])

  if (!real || (!bundled && !hourly))
    return (
      <Message>
        <p>{real ? c.gaps : c.daily}</p>
        <button type="button" className="btn hot" onClick={() => loadSource(START_SOURCE)}>
          {c.open}
        </button>
      </Message>
    )
  if (hourly === undefined) return <Message>{c.loading}</Message>
  if (!days || !picks)
    return (
      <Message>
        <p>{c.failed}</p>
        <button
          type="button"
          className="btn hot"
          onClick={() => {
            setFile(null)
            setAttempt(attempt + 1)
          }}
        >
          {c.retry}
        </button>
      </Message>
    )

  const day = days[sel]
  const older = codes[sel]?.fwi ?? 0
  const f1 = t.num.f1
  const rain = orig.days[sel]?.R ?? 0
  const later = day ? rainAfterReading(day) : 0
  const gap = day?.late == null ? 0 : day.late - older
  const label = (i: number) => dayLabel(t, year, i)
  const list = [
    [picks.newer, c.pickNewer],
    [picks.older, c.pickOlder],
    [picks.active, c.pickActive],
  ].filter((p): p is [number, string] => p[0] !== null)

  return (
    <div className="view cmp" id="compareView">
      {day ? (
        <>
          <div className="cmpmain">
            <div className="cmplegend" aria-hidden="true">
              <span>
                <i className="old" />
                {c.legendOlder}
              </span>
              <span>
                <i className="new" />
                {c.legendNewer}
              </span>
              <span>
                <i className="rain" />
                {c.legendRain}
              </span>
            </div>
            <DayChart
              day={day}
              older={older}
              label={c.chart(
                label(sel),
                f1(older),
                day.late === null ? '' : f1(day.late),
                f1(day.peak),
                c.clock(day.peakHour),
              )}
            />
          </div>
          <div className="cmpside">
            <h2>
              {c.title(
                label(sel),
                Math.abs(gap) < CLOSE ? c.same : gap > 0 ? c.newerHigher : c.olderHigher,
              )}
            </h2>
            <div className="cmpcards">
              <div>
                <span>{c.older}</span>
                <b id="cmpOlder">{f1(older)}</b>
                <small>{c.olderWhen}</small>
              </div>
              <div className="new">
                <span>{c.newer}</span>
                <b id="cmpNewer">{day.late === null ? '–' : f1(day.late)}</b>
                <small>{c.newerWhen}</small>
              </div>
            </div>
            <dl>
              <div>
                <dt>{c.peak}</dt>
                <dd id="cmpPeak">{c.peakAt(f1(day.peak), day.peakHour)}</dd>
              </div>
              <div title={c.activeHelp}>
                <dt>{c.active}</dt>
                <dd id="cmpActive">{c.hours(day.active)}</dd>
              </div>
            </dl>
            <p>
              {later >= 0.5 ? c.whyLater(f1(later)) : rain > 0.5 ? c.whyRain(f1(rain)) : c.whyDry}
            </p>
            {source.edited && <p className="help">{c.edited}</p>}
            <h3>{c.picks}</h3>
            <div className="cmppicks">
              {list.map(([i, text]) => (
                <button key={text} type="button" aria-pressed={i === sel} onClick={() => select(i)}>
                  <b>{label(i)}</b> {text}
                </button>
              ))}
            </div>
            <p className="help">
              {c.note}{' '}
              <a href={CODE_URL} target="_blank" rel="noopener">
                {c.source}
              </a>
            </p>
          </div>
        </>
      ) : (
        <div className="cmpmsg" role="status">
          <p>{startDay < SEASON_DAYS ? c.notStarted(label(startDay)) : c.never}</p>
        </div>
      )}
    </div>
  )
}
