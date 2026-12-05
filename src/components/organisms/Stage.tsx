import { lazy, Suspense, useState } from 'react'
import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { SourceChip } from '../molecules/SourceChip.tsx'
import { FloorView } from './FloorView.tsx'
import { LabView } from './LabView.tsx'

// the map's view, renderer and data load on demand, the first time a map mode is shown
const MapView = lazy(() => import('./MapView.tsx'))

/** Stage frame: title bar and one view per mode. Season's forest floor, Fire lab's hillside and the map (Fire map and Danger vs fires share it) are drawn here; What drives what is filled in its chunk. */
export function Stage() {
  const t = useT()
  const mode = useAppStore((s) => s.mode)
  const view = mode === 'danger' ? 'map' : mode
  // once opened, the map stays mounted so it keeps its view and loaded data
  const onMap = view === 'map'
  const [mapOpened, setMapOpened] = useState(onMap)
  if (onMap && !mapOpened) setMapOpened(true)
  return (
    <section className="stage box" aria-label={t.stage.label}>
      <div className="stagebar">
        <span id="stageTitle">{t.stage[mode].title}</span>
        <SourceChip />
        {t.stage[mode].sub && (
          <span className="lbl" id="stageSub">
            {t.stage[mode].sub}
          </span>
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
      <div className="view" id="exploreView" hidden={view !== 'explore'} />
    </section>
  )
}
