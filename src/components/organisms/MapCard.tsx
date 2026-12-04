import { useMemo } from 'react'
import { biggestFires } from '../../data/map/areas.ts'
import type { FireMapData } from '../../data/map/index.ts'
import { useT } from '../../i18n/index.ts'
import { useMapT } from '../../i18n/map.ts'
import { useAppStore } from '../../store/app.ts'
import { agencyName, mapDayLabel, mapView } from '../map.ts'

/**
 * The card for a picked fire (legacy `card` and `areaCard`): a reported fire from the Map tab's
 * list, or a fire area clicked on the map, with its numbers as they were when it was picked.
 */
export function MapCardView({ data }: { data: FireMapData | null }) {
  const t = useT()
  const m = useMapT()
  const card = useAppStore((s) => s.mapCard)
  const big = useMemo(() => (data ? biggestFires(data.fires)[0] : undefined), [data])
  const close = () => {
    useAppStore.getState().setMapCard(null)
    mapView.renderer?.clearPick()
  }
  const day = (d: number) => mapDayLabel(t, d)
  const n = m.num
  const cause = (c: string) => m.causes[c] || m.fireCard.noCause
  const x = (
    <button className="mapx" id="mapX" aria-label={m.close} onClick={close}>
      ×
    </button>
  )

  let body = null
  if (card?.kind === 'fire' && data) {
    const f = data.fires[card.id]!
    body = (
      <>
        {x}
        <span className="lbl">{m.fireCard.label}</span>
        <b>{n(f.ha)} ha</b>
        <span>
          {agencyName(m, f.ag) +
            ' · ' +
            (f.known ? m.fireCard.reported(day(f.d!)) : m.fireCard.noDate) +
            m.fireCard.cause(cause(f.cause))}
        </span>
        <span className="help">{m.fireCard.where(m.coord(f.lat), m.coord(Math.abs(f.lon)))}</span>
        {f === big && (
          <button
            className="btn sm hot"
            id="mapToSeason"
            onClick={() => {
              const s = useAppStore.getState()
              s.loadSource({ kind: 'real', id: 'on2026' })
              s.setMode('season')
            }}
          >
            {m.fireCard.toSeason}
          </button>
        )}
      </>
    )
  } else if (card?.kind === 'area') {
    const p = card.pick
    const ac = m.areaCard
    const now =
      p.day >= p.first && p.day <= p.last
        ? ac.heatOn(n(p.now), day(p.day))
        : p.day > p.last
          ? ac.noHeatAfter(day(p.last))
          : ''
    body = (
      <>
        {x}
        <span className="lbl">{ac.label}</span>
        <b>{ac.soFar(n(p.tot))}</b>
        <span>
          {ac.season(n(p.all), day(p.first)) + (p.last > p.first ? ac.last(day(p.last)) : '')}
        </span>
        <span className="help">{now + ac.pulse}</span>
        {p.fire && (
          <span className="help">
            {ac.matches(n(p.fire.ha), agencyName(m, p.fire.ag), cause(p.fire.cause))}
          </span>
        )}
        {p.canZoom && (
          <button className="btn sm" id="mapGo" onClick={() => mapView.renderer?.flyToArea(p.c)}>
            {ac.zoom}
          </button>
        )}
      </>
    )
  }
  return (
    <div className="mapcard" id="mapCard" hidden={!body}>
      {body}
    </div>
  )
}
