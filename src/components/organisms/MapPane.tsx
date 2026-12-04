import { useMemo } from 'react'
import { biggestFires, type ReportedFire } from '../../data/map/areas.ts'
import { useT } from '../../i18n/index.ts'
import { useMapSources, useMapT } from '../../i18n/map.ts'
import { useAppStore } from '../../store/app.ts'
import type { MapOptions } from '../../store/map.ts'
import { Html } from '../atoms/Html.tsx'
import { agencyName, mapDayLabel, mapView, useMapData } from '../map.ts'

const OPTS: (keyof MapOptions)[] = ['pulse', 'bob', 'flames']

/** Picks a fire from the list: shows its card, stops playback, goes to its start day and flies to it. */
function showFire(f: ReportedFire) {
  const s = useAppStore.getState()
  s.setMapCard({ kind: 'fire', id: f.id })
  s.setMapPlaying(false)
  if (f.known) s.setMapDay(Math.max(0, f.d!))
  mapView.renderer?.showFire(f)
}

/** Fire map's Map tab: playback options, the biggest reported fires and the data credit. */
export function MapPane() {
  const t = useT()
  const m = useMapT()
  const opt = useAppStore((s) => s.mapOpt)
  const setMapOpt = useAppStore((s) => s.setMapOpt)
  const data = useMapData()
  const top = useMemo(() => (data ? biggestFires(data.fires) : []), [data])
  const n = m.num
  return (
    <>
      <div className="sec">
        <h2>{m.panel.playback}</h2>
        <p className="help">{m.panel.playbackHelp}</p>
        <div className="checks">
          {OPTS.map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                id={'mapOpt_' + k}
                checked={opt[k]}
                onChange={(e) => setMapOpt(k, e.currentTarget.checked)}
              />{' '}
              {m.panel.opt[k]}
            </label>
          ))}
        </div>
      </div>
      <div className="sec">
        <h2>{m.panel.biggest}</h2>
        <p className="help">{m.panel.pick}</p>
        <p className="help" id="mapTotals">
          {data
            ? m.panel.totals(n(data.fires.length), n(data.fires.reduce((a, f) => a + f.ha, 0)))
            : ''}
        </p>
        <div id="mapTop">
          {top.map((f, i) => (
            <button className="fuelrow" data-fire={f.id} key={f.id} onClick={() => showFire(f)}>
              <span>
                {i + 1}. {agencyName(m, f.ag)}
                <span className="num">
                  {(f.known ? mapDayLabel(t, f.d!) : m.panel.noDate) +
                    ' · ' +
                    (m.causes[f.cause] || m.panel.noCause)}
                </span>
              </span>
              <span className="num" style={{ textAlign: 'right' }}>
                {n(f.ha)} ha
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="sec">
        <Html as="p" className="help" html={useMapSources().credit} />
      </div>
    </>
  )
}

export default MapPane
