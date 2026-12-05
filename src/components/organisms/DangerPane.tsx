import { useMemo } from 'react'
import { dangerSoFar } from '../../data/map/danger.ts'
import { useT } from '../../i18n/index.ts'
import { useMapT, type MapStrings } from '../../i18n/map.ts'
import { useAppStore } from '../../store/app.ts'
import { Html } from '../atoms/Html.tsx'
import { mapDayLabel, useMapDanger, useMapData } from '../map.ts'

/** A stacked bar of class shares; each segment's title names its class. */
function Segs({ id, v, names, m }: { id: string; v: number[]; names: string[]; m: MapStrings }) {
  return (
    <div className="dgseg" id={id}>
      {v.map((x, c) => (
        <i
          key={c}
          className={'sg' + (c + 1)}
          style={{ width: (x * 100).toFixed(2) + '%' }}
          title={m.danger.segTitle(names[c]!, x)}
        />
      ))}
    </div>
  )
}

/** Danger vs fires' tab: the season so far by danger class, the class key and what the map shows. */
export function DangerPane() {
  const t = useT()
  const m = useMapT()
  const p = m.danger.panel
  const day = useAppStore((s) => Math.floor(s.mapDay))
  const opt = useAppStore((s) => s.mapOpt)
  const { setMapOpt, setMapSpot } = useAppStore.getState()
  const data = useMapData()
  const danger = useMapDanger(data?.areas ?? null)
  const st = danger?.stats ?? null
  const so = useMemo(() => (st ? dangerSoFar(st, day) : null), [st, day])
  const names = t.dangerClasses as string[]
  const pct = m.danger.pct
  const n = m.num
  return (
    <>
      <div className="sec">
        <h2>{p.heading}</h2>
        <Html as="p" className="help" html={p.intro} />
        <div className="dgcmp">
          <div className="dgrow">
            <span className="dgl">{p.area}</span>
            {so ? (
              <Segs id="dgArea" v={so.area} names={names} m={m} />
            ) : (
              <div className="dgseg" id="dgArea" />
            )}
          </div>
          <div className="dgrow">
            <span className="dgl">{p.fire}</span>
            {so ? (
              <Segs id="dgFire" v={so.share} names={[...names, m.danger.noRating]} m={m} />
            ) : (
              <div className="dgseg" id="dgFire" />
            )}
          </div>
        </div>
        <Html
          as="p"
          className="dgsum"
          id="dgSum"
          live="polite"
          html={
            !so
              ? p.loading
              : so.total
                ? p.sum(
                    mapDayLabel(t, day),
                    pct(so.area[2]! + so.area[3]! + so.area[4]!),
                    pct(so.share[2]! + so.share[3]! + so.share[4]!),
                  )
                : p.noFire
          }
        />
        <table className="dgtab" id="dgTab">
          {so && (
            <tbody>
              <tr>
                {p.cols.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
              {names.map((name, c) => (
                <tr key={c}>
                  <td>
                    <i className={'sw sg' + (c + 1)} />
                    {name}
                  </td>
                  <td>{pct(so.area[c]!)}</td>
                  <td>
                    {pct(so.share[c]!)} <span className="k">{n(so.fire[c]!)} km²</span>
                  </td>
                </tr>
              ))}
              {so.fire[5] ? (
                <tr>
                  <td>
                    <i className="sw sg6" />
                    {m.danger.noRating}
                  </td>
                  <td />
                  <td>
                    {pct(so.share[5]!)} <span className="k">{n(so.fire[5])} km²</span>
                  </td>
                </tr>
              ) : null}
            </tbody>
          )}
        </table>
        <p className="help">{p.count}</p>
      </div>
      <div className="sec">
        <h2>{p.classes}</h2>
        <div className="dgkey">
          {p.key.map(([name, range], c) => (
            <span key={c}>
              <i className={'sw sg' + (c + 1)} />
              <b>{name}</b> {range}
            </span>
          ))}
        </div>
        <p className="help">{p.classesHelp}</p>
      </div>
      <div className="sec">
        <h2>{p.show}</h2>
        <div className="checks">
          <label>
            <input
              type="checkbox"
              id="dgOpt_fires"
              checked={opt.fires}
              onChange={(e) => setMapOpt('fires', e.currentTarget.checked)}
            />{' '}
            {p.opt.fires}
          </label>
          <label>
            <input
              type="checkbox"
              id="dgOpt_spot"
              checked={opt.spot}
              onChange={(e) => setMapSpot(e.currentTarget.checked)}
            />{' '}
            {p.opt.spot}
          </label>
          <label>
            <input
              type="checkbox"
              id="dgOpt_pulse"
              checked={opt.pulse}
              onChange={(e) => setMapOpt('pulse', e.currentTarget.checked)}
            />{' '}
            {p.opt.pulse}
          </label>
        </div>
        <p className="help">{p.showHelp}</p>
      </div>
    </>
  )
}

export default DangerPane
