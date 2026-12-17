import { useEffect, useRef } from 'react'
import { REAL_SEASONS } from '../../data/index.ts'
import { dayLabel, STRINGS, useSeasonStrings, useT } from '../../i18n/index.ts'
import { createTimeline, type TimelineRenderer } from '../../renderers/timeline.ts'
import { useAppStore } from '../../store/app.ts'
import { isDayEdited } from '../../store/season.ts'
import { danger, reduceMotion } from '../season.ts'
import { escapeHtml, hideTip, showTip } from '../tip.ts'

/** The season chart and weather strip in the dock. */
export function Timeline() {
  const t = useT()
  const ss = useSeasonStrings()
  const chart = useRef<SVGSVGElement>(null)
  const strip = useRef<SVGSVGElement>(null)
  const tl = useRef<TimelineRenderer | null>(null)
  const {
    days,
    codes,
    ghost,
    startDay,
    sel,
    metric,
    source,
    loadedAt,
    brush,
    mode,
    dockOpen,
    compareLine,
  } = useAppStore()

  useEffect(() => {
    const c = chart.current
    const s = strip.current
    if (!c || !s) return
    const get = useAppStore.getState
    const r = createTimeline(c, s, {
      reduce: reduceMotion,
      press: () => get().setPlaying(false),
      select: (i) => get().select(i),
      paintStart: () => get().beginEdit(),
      paint: (i) => get().paint(i),
      hover: (which, i, x, y) => {
        if (i == null) return hideTip()
        const st = get()
        const tt = STRINGS[st.lang]
        const cs = st.codes[i]
        const w = st.days[i]
        if (!cs || !w) return
        let h =
          '<b>' +
          escapeHtml(dayLabel(tt, st.year, i)) +
          '</b>' +
          (isDayEdited(st, i)
            ? ' <span class="k">' + escapeHtml(tt.chart.tipEdited) + '</span>'
            : '') +
          '<br>'
        if (which === 'chart')
          h += cs.pre
            ? '<span class="k">' + escapeHtml(tt.chart.tipNotStarted) + '</span>'
            : escapeHtml(tt.dock.metrics[st.metric] + ' ' + tt.num.f1(cs[st.metric])) +
              (st.metric === 'fwi'
                ? ' <span class="k">· ' + escapeHtml(danger(tt, cs.fwi).name) + '</span>'
                : '')
        else h += escapeHtml(tt.chart.tipWx(w.T, w.H, w.W, w.R))
        showTip(h, x, y)
      },
    })
    tl.current = r
    r.start()
    return () => {
      r.dispose()
      tl.current = null
    }
  }, [])

  const fireDay = source.kind === 'real' ? REAL_SEASONS[source.id]?.fireDay : undefined
  const fireLabel =
    source.kind === 'real'
      ? (ss.real as Record<string, { fireLabel: string }>)[source.id]?.fireLabel
      : undefined
  const visible = mode === 'season' && dockOpen

  useEffect(() => {
    // like the legacy app, the timeline redraws when Season mode or the dock opens again
    if (!visible) return
    tl.current?.update({
      days,
      codes,
      ghost,
      second: compareLine,
      startDay,
      sel,
      metric,
      loadedAt,
      painting: !!brush,
      fire: fireDay != null && fireLabel ? { day: fireDay, label: fireLabel } : null,
      labels: {
        months: t.day.months,
        metric: t.dock.metrics,
        notStarted: t.chart.notStarted,
        fireStarts: t.chart.fireStarts,
        fireLabelRoom: t.chart.fireLabelRoom,
        rows: t.chart.rows,
        rowsShort: t.chart.rowsShort,
      },
    })
  }, [
    days,
    codes,
    ghost,
    startDay,
    sel,
    metric,
    loadedAt,
    brush,
    fireDay,
    fireLabel,
    t,
    visible,
    compareLine,
  ])

  return (
    <>
      <svg id="chart" ref={chart} tabIndex={0} role="img" aria-label={t.chart.chartLabel} />
      <svg id="strip" ref={strip} tabIndex={0} role="img" aria-label={t.chart.stripLabel} />
    </>
  )
}
