import { useEffect, useRef } from 'react'
import type { FireAreas } from '../../data/map/areas.ts'
import { useT } from '../../i18n/index.ts'
import { useMapT } from '../../i18n/map.ts'
import { createMapTimeline, type MapTimelineRenderer } from '../../renderers/mapTimeline.ts'
import { useAppStore } from '../../store/app.ts'
import { mapDayLabel } from '../map.ts'
import { escapeHtml, hideTip, showTip } from '../tip.ts'

/** The season timeline under the map: bars and line, a cursor that follows playback, scrubbing. */
export function MapTimeline({ data }: { data: FireAreas | null }) {
  const t = useT()
  const m = useMapT()
  const svg = useRef<SVGSVGElement>(null)
  const tl = useRef<MapTimelineRenderer | null>(null)
  const dataRef = useRef(data)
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
        r.update(dataRef.current, s.mapDay, tRef.current.day.months as string[])
    })
    return () => {
      unsub()
      r.dispose()
      tl.current = null
    }
  }, [])

  useEffect(() => {
    dataRef.current = data
    tRef.current = t
    mRef.current = m
    tl.current?.update(data, useAppStore.getState().mapDay, t.day.months as string[])
  }, [data, t, m])

  return <svg id="mapTl" role="img" aria-label={m.timelineLabel} ref={svg} />
}
