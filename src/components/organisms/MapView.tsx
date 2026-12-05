import { Fragment, useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n/index.ts'
import { useMapT, type MapStrings } from '../../i18n/map.ts'
import { gridClass, type DangerStats } from '../../data/map/danger.ts'
import type { MapDanger } from '../../data/map/index.ts'
import type { MapHover, MapRenderer } from '../../renderers/map.ts'
import { useAppStore } from '../../store/app.ts'
import { mapDayLabel, mapView, useMapDanger, useMapData } from '../map.ts'
import { reduceMotion } from '../season.ts'
import { escapeHtml, hideTip, showTip } from '../tip.ts'
import { MapCardView } from './MapCard.tsx'
import { MapTimeline } from './MapTimeline.tsx'

/**
 * The stage of Fire map and Danger vs fires: the pixel map of Canada (canvas, loaded with the map
 * data the first time a map mode is shown), the date and the day's totals, zoom buttons (and in
 * Danger vs fires the spotlight), the card for a picked fire, and the playback bar with the season
 * timeline. Danger vs fires draws the day's FWI map under the fires.
 */
export function MapView({ hidden }: { hidden: boolean }) {
  const t = useT()
  const m = useMapT()
  const day = useAppStore((s) => Math.floor(s.mapDay))
  const playing = useAppStore((s) => s.mapPlaying)
  const speed = useAppStore((s) => s.mapSpeed)
  const isDanger = useAppStore((s) => s.mode === 'danger')
  const spot = useAppStore((s) => s.mapOpt.spot)
  const { stepMapDay, toggleMapPlay, cycleMapSpeed, setMapSpot } = useAppStore.getState()

  // the map has been shown at least once (state adjusted during render, as React recommends)
  const [opened, setOpened] = useState(!hidden)
  if (!hidden && !opened) setOpened(true)
  const data = useMapData()
  const ready = opened && data ? data : null
  const danger = useMapDanger(ready?.areas ?? null)
  const dangerRef = useRef<MapDanger | null>(danger)

  const view = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLCanvasElement>(null)
  const fx = useRef<HTMLCanvasElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const scene = useRef<MapRenderer | null>(null)
  const hiddenRef = useRef(hidden)
  const tRef = useRef(t)
  const mRef = useRef(m)
  const [scale, setScale] = useState<{ width: number; km: number; block: number } | null>(null)
  useEffect(() => {
    hiddenRef.current = hidden
    tRef.current = t
    mRef.current = m
    dangerRef.current = danger
  }, [hidden, t, m, danger])

  // the renderer loads with the map data, the first time the map is shown
  useEffect(() => {
    if (!ready) return
    let gone = false
    import('../../renderers/map.ts').then(({ createMap }) => {
      const el = { view: view.current, base: base.current, fx: fx.current, foot: foot.current }
      if (gone || !el.view || !el.base || !el.fx || !el.foot) return
      const st = useAppStore.getState
      const r = createMap({ view: el.view, base: el.base, fx: el.fx, foot: el.foot }, ready, {
        getDay: () => st().mapDay,
        setDay: (d) => st().setMapDay(d),
        isPlaying: () => st().mapPlaying,
        setPlaying: (on) => st().setMapPlaying(on),
        speed: () => st().mapSpeed,
        opt: () => st().mapOpt,
        isHidden: () => hiddenRef.current,
        isDanger: () => st().mode === 'danger',
        grid: () => dangerRef.current?.grid ?? null,
        reduce: reduceMotion,
        hover: (h, x, y) => {
          if (h) showTip(hoverHtml(tRef.current, mRef.current, h), x, y)
          else hideTip()
        },
        pick: (p) => st().setMapCard(p ? { kind: 'area', pick: p } : null),
        scale: (width, km, block) => setScale({ width, km, block }),
        lightningLabel: () => mRef.current.lightning,
      })
      scene.current = r
      mapView.renderer = r
      if (!hiddenRef.current) r.start()
    })
    return () => {
      gone = true
      scene.current?.dispose()
      if (mapView.renderer === scene.current) mapView.renderer = null
      scene.current = null
    }
  }, [ready])

  useEffect(() => {
    if (!hidden) scene.current?.start()
  }, [hidden])

  const a = ready?.areas
  const sub = !isDanger
    ? m.hudSub
    : danger?.grid.meta.miss.includes(day)
      ? m.danger.hudSubMissing
      : m.danger.hudSub
  return (
    <div className="view" id="mapView" hidden={hidden} ref={view}>
      <canvas id="mapBase" aria-hidden="true" ref={base} />
      <canvas
        id="mapFx"
        tabIndex={0}
        role="img"
        aria-label={m.canvasLabel}
        aria-description={m.canvasKeys}
        ref={fx}
      />
      <div className="hud tl maphud">
        <small id="mapHudSub">{sub}</small>
        <span className="mapdate" id="mapDate">
          {m.date(mapDayLabel(t, day))}
        </span>
      </div>
      <div className="hud tr mapstats" id="mapStats">
        <span className="fs" data-term="hotspot">
          <small>
            <em className="full">{m.stats.seen.full}</em>
            <em className="sh">{m.stats.seen.short}</em>
          </small>
          <b id="mapN">{a ? m.num(a.cumKm[day]!) : '0'}</b>
        </span>
        <span className="fs">
          <small>
            <em className="full">{m.stats.today.full}</em>
            <em className="sh">{m.stats.today.short}</em>
          </small>
          <b id="mapHa">{a ? m.num(a.newKm[day]!) : '0'}</b>
        </span>
        <span className="fs" data-term="firearea">
          <small>
            <em className="full">{m.stats.burning.full}</em>
            <em className="sh">{m.stats.burning.short}</em>
          </small>
          <b id="mapNew">{a ? m.num(a.activeN[day]!) : '0'}</b>
        </span>
        <DangerStatsHud m={m} danger={danger?.stats ?? null} day={day} />
        <span className="mscale">
          <i id="mapScaleBar" style={scale ? { width: scale.width + 'px' } : undefined} />
          <small id="mapScaleT">{scale ? m.scale(scale.km, scale.block) : ''}</small>
        </span>
      </div>
      <div className="mapzoom">
        <button
          className="btn sm sq"
          id="mapZin"
          aria-label={m.zoomIn}
          onClick={() => scene.current?.zoomIn()}
        >
          +
        </button>
        <button
          className="btn sm sq"
          id="mapZout"
          aria-label={m.zoomOut}
          onClick={() => scene.current?.zoomOut()}
        >
          −
        </button>
        <button className="btn sm" id="mapFit" onClick={() => scene.current?.fit()}>
          {m.fit}
        </button>
        <button
          className="btn sm spotbtn"
          id="mapSpot"
          aria-pressed={spot}
          title={m.danger.spotTitle}
          onClick={() => setMapSpot(!spot)}
        >
          {m.danger.spot}
        </button>
      </div>
      <MapCardView data={ready} />
      <div className="mapfoot" id="mapFoot" ref={foot}>
        <div className="row nowrap">
          <button
            className="btn sm sq"
            id="mapPrev"
            aria-label={m.previous}
            onClick={() => stepMapDay(-1)}
          >
            ◀
          </button>
          <button className="btn sm hot" id="mapPlay" onClick={toggleMapPlay}>
            <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span> {playing ? m.pause : m.play}
          </button>
          <button
            className="btn sm sq"
            id="mapNext"
            aria-label={m.next}
            onClick={() => stepMapDay(1)}
          >
            ▶
          </button>
          <button
            className="btn sm"
            id="mapSpeed"
            aria-description={m.speedLabel}
            onClick={cycleMapSpeed}
          >
            {m.speed(speed)}
          </button>
          <span className="lbl maplegend dglegend" id="dgLegend">
            {t.dangerClasses.map((c, k) => (
              <Fragment key={k}>
                <i className={'lg sg' + (k + 1)} />
                {c}{' '}
              </Fragment>
            ))}
            <i className="lg dnew" />
            {m.danger.legend.fresh} <i className="lg dburn" />
            {m.danger.legend.burn}
          </span>
          <span className="lbl maplegend" id="mapLegend">
            <i className="lg new" />
            {m.legend.new} <i className="lg burn" />
            {m.legend.burn} <i className="lg scar" />
            {m.legend.scar} <span aria-hidden="true">⚡</span>
            {m.legend.lightning}
          </span>
          <span className="lbl maphint">{m.hint}</span>
        </div>
        <MapTimeline data={a ?? null} danger={isDanger ? (danger?.stats ?? null) : null} />
      </div>
    </div>
  )
}

/** Today's danger numbers and class bar (legacy renderHud). The bar shows in both map modes; the numbers only in Danger vs fires. */
function DangerStatsHud({
  m,
  danger,
  day,
}: {
  m: MapStrings
  danger: DangerStats | null
  day: number
}) {
  const s = danger?.share[day] ?? null
  const nw = danger?.fresh[day]
  const tot = nw ? nw.reduce((p, q) => p + q, 0) : 0
  const hi = nw ? nw[2]! + nw[3]! + nw[4]! : 0
  return (
    <>
      <span className="ds" data-term="dclass">
        <small>
          <em className="full">{m.stats.highMap.full}</em>
          <em className="sh">{m.stats.highMap.short}</em>
        </small>
        <b id="dgHi">
          {danger ? (s ? m.stats.percent(s[2]! + s[3]! + s[4]!) : m.stats.noMap) : '–'}
        </b>
      </span>
      <span className="ds">
        <small>
          <em className="full">{m.stats.newArea.full}</em>
          <em className="sh">{m.stats.newArea.short}</em>
        </small>
        <b id="dgNewT">{danger ? m.num(tot) : '0'}</b>
      </span>
      <span className="ds">
        <small>
          <em className="full">{m.stats.newHigh.full}</em>
          <em className="sh">{m.stats.newHigh.short}</em>
        </small>
        <b id="dgNewHi">{danger && tot && s ? m.stats.percent(hi / tot) : '–'}</b>
      </span>
      <span className="ds dgbar" id="dgBar" title={m.stats.barTitle}>
        {danger &&
          (s ?? [0, 0, 0, 0, 0]).map((x, c) => (
            <i key={c} className={'sg' + (c + 1)} style={{ width: (x * 100).toFixed(2) + '%' }} />
          ))}
      </span>
    </>
  )
}

/**
 * The hover tip (legacy `pick`): on Danger vs fires the FWI and its class first, then the fire
 * area's lines (its first line in bold on Fire map only). Built only from the page's own strings and numbers.
 */
function hoverHtml(t: ReturnType<typeof useT>, m: MapStrings, h: MapHover): string {
  const n = m.num
  const day = mapDayLabel(t, h.day)
  let o = ''
  if (h.fwi !== null)
    o =
      '<b>' +
      escapeHtml(m.danger.tip.fwi(h.fwi, t.dangerClasses[gridClass(h.fwi)]!)) +
      '</b> <span class="k">' +
      escapeHtml(m.danger.tip.on(day)) +
      '</span>'
  const a = h.area
  if (!a) return o
  const heat =
    h.day >= a.first && h.day <= a.last && a.now
      ? '<span class="hot">' + escapeHtml(m.tip.heatOn(n(a.now), day)) + '</span>'
      : '<span class="k">' + escapeHtml(m.tip.noHeat(day)) + '</span>'
  const seen = escapeHtml(m.tip.seen(n(a.tot)))
  return (
    (o ? o + '<br>' : '') +
    (h.danger ? seen : '<b>' + seen + '</b>') +
    '<br>' +
    heat +
    '<br><span class="k">' +
    escapeHtml(m.tip.firstSeen(mapDayLabel(t, a.first))) +
    (a.fire ? escapeHtml(m.tip.reported(n(a.fire.ha))) : '') +
    '</span>'
  )
}
export default MapView
