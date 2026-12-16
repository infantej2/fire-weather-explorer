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
// the old vs new FWI view, its strings, the FWI2025 engine and the hourly weather too
const CompareView = lazy(() => import('./CompareView.tsx'))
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
  const seasonView = useAppStore((s) => s.seasonView)
  const setSeasonView = useAppStore((s) => s.setSeasonView)
  const onCompare = view === 'season' && seasonView === 'compare'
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
        {view === 'season' && (
          <span className="viewswitch" data-added role="group" aria-label={t.stage.views.label}>
            {(['floor', 'compare'] as const).map((v) => (
              <button
                key={v}
                type="button"
                data-view={v}
                aria-pressed={seasonView === v}
                onClick={() => setSeasonView(v)}
              >
                {t.stage.views[v]}
              </button>
            ))}
          </span>
        )}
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
              {onCompare ? t.stage.compareSub : t.stage[mode].sub}
            </span>
          )
        )}
        {onExplore && (
          <Suspense fallback={null}>
            <ExploreQuick />
          </Suspense>
        )}
      </div>
      <FloorView hidden={view !== 'season' || onCompare} />
      {onCompare && (
        <Suspense fallback={<div className="view" id="compareView" />}>
          <CompareView />
        </Suspense>
      )}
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
