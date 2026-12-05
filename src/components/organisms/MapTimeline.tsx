import { useEffect, useRef } from 'react'
import type { FireAreas } from '../../data/map/areas.ts'
import type { DangerStats } from '../../data/map/danger.ts'
import { useT } from '../../i18n/index.ts'
import { useMapT } from '../../i18n/map.ts'
import {
  createMapTimeline,
  type MapTimelineData,
  type MapTimelineRenderer,
} from '../../renderers/mapTimeline.ts'
import { useAppStore } from '../../store/app.ts'
import { mapDayLabel } from '../map.ts'
import { escapeHtml, hideTip, showTip } from '../tip.ts'

/** What the timeline draws: the fire areas' daily totals and, in Danger vs fires, each day's classes. */
const timelineData = (a: FireAreas | null, dg: DangerStats | null): MapTimelineData | null =>
  a && { newKm: a.newKm, cumKm: a.cumKm, share: dg?.share ?? null }

/**
 * The season timeline under the map: bars and line (Fire map) or each day's danger classes over the
 * new fire area (Danger vs fires, once its maps are loaded), a cursor that follows playback, scrubbing.
 */
export function MapTimeline({
  data,
  danger,
}: {
  data: FireAreas | null
  danger: DangerStats | null
}) {
  const t = useT()
  const m = useMapT()
  const svg = useRef<SVGSVGElement>(null)
  const tl = useRef<MapTimelineRenderer | null>(null)
  const dataRef = useRef(data)
  const dangerRef = useRef(danger)
  const tRef = useRef(t)
  const mRef = useRef(m)

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const st = useAppStore.getState
    const r = createMapTimeline(el, {
      press: () => st().setMapPlaying(false),
      seek: (d) => st().setMapDay(d),
      hover: (d, x, y) => {
        const a = dataRef.current
        const tt = tRef.current
        const mt = mRef.current
        if (d === null || !a) return hideTip()
        const n = mt.num
        const dg = dangerRef.current
        if (dg) {
          // Danger vs fires: the day's map rated High or above, and its new fire area
          const sh = dg.share[d]
          const nw = dg.fresh[d]!
          const tot = nw.reduce((p, q) => p + q, 0)
          const pct = mt.danger.pct
          return showTip(
            '<b>' +
              escapeHtml(mapDayLabel(tt, d)) +
              '</b><br>' +
              (sh
                ? escapeHtml(mt.danger.tip.highMap(pct(sh[2]! + sh[3]! + sh[4]!)))
                : '<span class="k">' + escapeHtml(mt.danger.tip.noMap) + '</span>') +
              '<br>' +
              escapeHtml(mt.danger.tip.fresh(n(tot))) +
              (tot && sh
                ? ' <span class="k">' +
                  escapeHtml(mt.danger.tip.inHigh(pct((nw[2]! + nw[3]! + nw[4]!) / tot))) +
                  '</span>'
                : ''),
            x,
            y,
          )
        }
        showTip(
          '<b>' +
            escapeHtml(mapDayLabel(tt, d)) +
            '</b><br>' +
            escapeHtml(mt.tip.newly(n(a.newKm[d]!))) +
            '<br><span class="k">' +
            escapeHtml(mt.tip.soFar(n(a.cumKm[d]!), n(a.activeN[d]!))) +
            '</span>',
          x,
          y,
        )
      },
    })
    tl.current = r
    r.start()
    // playback moves only the cursor and the veil, without a React render per frame
    const unsub = useAppStore.subscribe((s, prev) => {
      if (s.mapDay !== prev.mapDay)
        r.update(
          timelineData(dataRef.current, dangerRef.current),
          s.mapDay,
          tRef.current.day.months as string[],
        )
    })
    return () => {
      unsub()
      r.dispose()
      tl.current = null
    }
  }, [])

  useEffect(() => {
    dataRef.current = data
    dangerRef.current = danger
    tRef.current = t
    mRef.current = m
    tl.current?.update(
      timelineData(data, danger),
      useAppStore.getState().mapDay,
      t.day.months as string[],
    )
  }, [data, danger, t, m])

  return <svg id="mapTl" role="img" aria-label={m.timelineLabel} ref={svg} />
}
