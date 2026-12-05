import { lazy, Suspense, useState } from 'react'
import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { SourceChip } from '../molecules/SourceChip.tsx'
import { FloorView } from './FloorView.tsx'
import { LabView } from './LabView.tsx'

// the map's view, renderer and data load on demand, the first time a map mode is shown
const MapView = lazy(() => import('./MapView.tsx'))
// What drives what's view, chart and strings load on demand too
const ExploreView = lazy(() => import('./ExploreView.tsx'))
const ExploreTitle = lazy(() =>
  import('./ExploreView.tsx').then((m) => ({ default: m.ExploreTitle })),
)
const ExploreSub = lazy(() => import('./ExploreView.tsx').then((m) => ({ default: m.ExploreSub })))
const ExploreQuick = lazy(() =>
  import('./ExploreView.tsx').then((m) => ({ default: m.ExploreQuick })),
)

/** Stage frame: title bar and one view per mode. Season's forest floor, Fire lab's hillside, What drives what's chart and the map (Fire map and Danger vs fires share it) are drawn here. */
export function Stage() {
  const t = useT()
  const mode = useAppStore((s) => s.mode)
  const view = mode === 'danger' ? 'map' : mode
  // once opened, the map stays mounted so it keeps its view and loaded data
  const onMap = view === 'map'
  const [mapOpened, setMapOpened] = useState(onMap)
  if (onMap && !mapOpened) setMapOpened(true)
  const onExplore = view === 'explore'
  const [exploreOpened, setExploreOpened] = useState(onExplore)
  if (onExplore && !exploreOpened) setExploreOpened(true)
  return (
    <section className="stage box" aria-label={t.stage.label}>
      <div className="stagebar">
        <span id="stageTitle">
          {onExplore ? (
            <Suspense fallback={t.stage.explore.title}>
              <ExploreTitle />
            </Suspense>
          ) : (
            t.stage[mode].title
          )}
        </span>
        <SourceChip />
        {onExplore ? (
          <span className="lbl" id="stageSub">
            <Suspense fallback={null}>
              <ExploreSub />
            </Suspense>
          </span>
        ) : (
          t.stage[mode].sub && (
            <span className="lbl" id="stageSub">
              {t.stage[mode].sub}
            </span>
          )
        )}
        {onExplore && (
          <Suspense fallback={null}>
            <ExploreQuick />
          </Suspense>
        )}
      </div>
      <FloorView hidden={view !== 'season'} />
      <LabView hidden={view !== 'lab'} />
      {onMap || mapOpened ? (
        <Suspense fallback={<div className="view" id="mapView" hidden={!onMap} />}>
          <MapView hidden={!onMap} />
        </Suspense>
      ) : (
        <div className="view" id="mapView" hidden />
      )}
      {onExplore || exploreOpened ? (
        <Suspense fallback={<div className="view" id="exploreView" hidden={!onExplore} />}>
          <ExploreView hidden={!onExplore} />
        </Suspense>
      ) : (
        <div className="view" id="exploreView" hidden />
      )}
    </section>
  )
}
