import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { SourceChip } from '../molecules/SourceChip.tsx'
import { FloorView } from './FloorView.tsx'

/** Stage frame: title bar and one view per mode. Season's forest floor is drawn here; the other views are filled in chunks 7 to 9. */
export function Stage() {
  const t = useT()
  const mode = useAppStore((s) => s.mode)
  const view = mode === 'danger' ? 'map' : mode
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
      <div className="view" id="labView" hidden={view !== 'lab'} />
      <div className="view" id="mapView" hidden={view !== 'map'} />
      <div className="view" id="exploreView" hidden={view !== 'explore'} />
    </section>
  )
}
